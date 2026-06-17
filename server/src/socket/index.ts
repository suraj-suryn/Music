import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { Room } from '../models/Room';
import { Queue } from '../models/Queue';
import { Playback } from '../models/Playback';

interface SocketUser {
  userId: string;
  username: string;
}

declare module 'socket.io' {
  interface Socket {
    user?: SocketUser;
    roomId?: string;
    role?: string;
  }
}

export function registerSocketHandlers(io: Server) {
  // JWT auth middleware on handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = jwt.verify(token as string, process.env.JWT_SECRET!) as SocketUser;
      socket.user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    // ── CLOCK SYNC ─────────────────────────────────────────────
    socket.on('CLOCK_PING', (data: { t1: number; seq: number }) => {
      const t2 = Date.now();
      socket.emit('CLOCK_PONG', { t1: data.t1, t2, t3: Date.now(), seq: data.seq });
    });

    // ── JOIN ROOM ───────────────────────────────────────────────
    socket.on('JOIN_ROOM', async (roomId: string) => {
      const room = await Room.findById(roomId);
      if (!room) { socket.emit('ERROR', { message: 'Room not found' }); return; }
      const member = room.members.find((m) => String(m.userId) === socket.user!.userId);
      if (!member) { socket.emit('ERROR', { message: 'Not a member of this room' }); return; }

      socket.roomId = roomId;
      socket.role = member.role;
      socket.join(roomId);

      // Send current state snapshot to the joining client
      const [queue, playback] = await Promise.all([
        Queue.findOne({ roomId }),
        Playback.findOne({ roomId }),
      ]);
      socket.emit('ROOM_STATE', {
        members: room.members,
        queue: queue?.tracks || [],
        playback: playback || null,
      });

      // Notify others
      io.to(roomId).emit('MEMBER_UPDATE', { members: room.members });
    });

    // ── LEAVE ROOM ──────────────────────────────────────────────
    socket.on('LEAVE_ROOM', () => {
      if (socket.roomId) {
        socket.leave(socket.roomId);
        socket.roomId = undefined;
      }
    });

    // ── PLAYBACK — DJ ONLY ──────────────────────────────────────
    socket.on('PLAY', async (data: { positionMs?: number }) => {
      if (!canControlPlayback(socket)) { socket.emit('ERROR', { message: 'DJ role required' }); return; }
      const executeAt = Date.now() + 500; // 500ms scheduled start for sync
      const positionMs = data.positionMs ?? 0;
      await Playback.findOneAndUpdate(
        { roomId: socket.roomId },
        { isPlaying: true, positionAtStartMs: positionMs, startedAtServerTime: executeAt },
        { upsert: true }
      );
      io.to(socket.roomId!).emit('PLAYBACK_STATE', {
        action: 'PLAY', positionMs, executeAt, isPlaying: true,
      });
    });

    socket.on('PAUSE', async () => {
      if (!canControlPlayback(socket)) { socket.emit('ERROR', { message: 'DJ role required' }); return; }
      const playback = await Playback.findOne({ roomId: socket.roomId });
      const currentMs = playback
        ? playback.positionAtStartMs + (Date.now() - playback.startedAtServerTime)
        : 0;
      await Playback.findOneAndUpdate(
        { roomId: socket.roomId },
        { isPlaying: false, positionAtStartMs: currentMs, startedAtServerTime: Date.now() }
      );
      io.to(socket.roomId!).emit('PLAYBACK_STATE', {
        action: 'PAUSE', positionMs: currentMs, isPlaying: false,
      });
    });

    socket.on('SEEK', async (data: { positionMs: number }) => {
      if (!canControlPlayback(socket)) { socket.emit('ERROR', { message: 'DJ role required' }); return; }
      const executeAt = Date.now() + 500;
      await Playback.findOneAndUpdate(
        { roomId: socket.roomId },
        { positionAtStartMs: data.positionMs, startedAtServerTime: executeAt, isPlaying: true }
      );
      io.to(socket.roomId!).emit('PLAYBACK_STATE', {
        action: 'SEEK', positionMs: data.positionMs, executeAt, isPlaying: true,
      });
    });

    socket.on('SKIP', async () => {
      if (!canControlPlayback(socket)) { socket.emit('ERROR', { message: 'DJ role required' }); return; }
      const queue = await Queue.findOne({ roomId: socket.roomId });
      if (!queue || queue.tracks.length === 0) {
        io.to(socket.roomId!).emit('QUEUE_EMPTY', {});
        return;
      }
      const [, ...remaining] = queue.tracks;
      const next = remaining[0] || null;
      queue.tracks = remaining;
      await queue.save();

      if (next) {
        const executeAt = Date.now() + 500;
        await Playback.findOneAndUpdate(
          { roomId: socket.roomId },
          {
            trackId: next.id, source: next.source, trackUrl: next.url, trackTitle: next.title,
            positionAtStartMs: 0, startedAtServerTime: executeAt, isPlaying: true,
          }
        );
        io.to(socket.roomId!).emit('TRACK_CHANGE', { track: next, executeAt });
      }
      io.to(socket.roomId!).emit('QUEUE_UPDATE', { queue: remaining });
    });

    socket.on('LOAD_TRACK', async (track: { id: string; source: string; url: string; title: string; durationMs: number }) => {
      if (!canControlPlayback(socket)) { socket.emit('ERROR', { message: 'DJ role required' }); return; }
      const executeAt = Date.now() + 500;
      await Playback.findOneAndUpdate(
        { roomId: socket.roomId },
        {
          trackId: track.id, source: track.source, trackUrl: track.url, trackTitle: track.title,
          positionAtStartMs: 0, startedAtServerTime: executeAt, isPlaying: true,
        },
        { upsert: true }
      );
      io.to(socket.roomId!).emit('TRACK_CHANGE', { track, executeAt });
    });

    // ── QUEUE — ANY MEMBER ──────────────────────────────────────
    socket.on('QUEUE_ADD', async (track: { id: string; source: string; url: string; title: string; thumbnail?: string; durationMs: number }) => {
      if (!socket.roomId) return;
      const queue = await Queue.findOneAndUpdate(
        { roomId: socket.roomId },
        {
          $push: {
            tracks: { ...track, addedBy: socket.user!.username, addedAt: new Date() },
          },
        },
        { new: true, upsert: true }
      );
      io.to(socket.roomId).emit('QUEUE_UPDATE', { queue: queue?.tracks || [] });
    });

    socket.on('QUEUE_REMOVE', async (trackId: string) => {
      if (!canControlPlayback(socket)) { socket.emit('ERROR', { message: 'DJ or Admin required' }); return; }
      const queue = await Queue.findOne({ roomId: socket.roomId });
      if (!queue) return;
      queue.tracks = queue.tracks.filter((t) => t.id !== trackId);
      await queue.save();
      io.to(socket.roomId!).emit('QUEUE_UPDATE', { queue: queue.tracks });
    });

    // ── ADMIN — ROLE MANAGEMENT ─────────────────────────────────
    socket.on('GRANT_DJ', async (targetUserId: string) => {
      if (socket.role !== 'admin') { socket.emit('ERROR', { message: 'Admin only' }); return; }
      const room = await Room.findById(socket.roomId);
      if (!room) return;
      // Remove DJ from current holder
      room.members = room.members.map((m) => ({
        ...m, role: m.role === 'dj' ? 'listener' : m.role,
      })) as any;
      // Grant DJ to target
      const target = room.members.find((m) => String(m.userId) === targetUserId);
      if (target && target.role !== 'admin') target.role = 'dj';
      await room.save();
      // Update socket role for that socket
      const sockets = await io.in(socket.roomId!).fetchSockets();
      for (const s of sockets) {
        if ((s as any).user?.userId === targetUserId) (s as any).role = 'dj';
        if ((s as any).user?.userId !== targetUserId && (s as any).role === 'dj') (s as any).role = 'listener';
      }
      io.to(socket.roomId!).emit('MEMBER_UPDATE', { members: room.members });
      io.to(socket.roomId!).emit('ROLE_CHANGE', { userId: targetUserId, newRole: 'dj' });
    });

    socket.on('REVOKE_DJ', async (targetUserId: string) => {
      if (socket.role !== 'admin') { socket.emit('ERROR', { message: 'Admin only' }); return; }
      const room = await Room.findById(socket.roomId);
      if (!room) return;
      const target = room.members.find((m) => String(m.userId) === targetUserId);
      if (target?.role === 'dj') target.role = 'listener';
      await room.save();
      io.to(socket.roomId!).emit('MEMBER_UPDATE', { members: room.members });
      io.to(socket.roomId!).emit('ROLE_CHANGE', { userId: targetUserId, newRole: 'listener' });
    });

    // ── DISCONNECT ──────────────────────────────────────────────
    socket.on('disconnect', () => {
      if (socket.roomId) {
        io.to(socket.roomId).emit('MEMBER_ONLINE', {
          userId: socket.user?.userId, online: false,
        });
      }
    });
  });
}

function canControlPlayback(socket: Socket): boolean {
  return socket.role === 'admin' || socket.role === 'dj';
}
