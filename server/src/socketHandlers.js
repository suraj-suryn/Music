const { RoomManager, RateLimiter, AVATAR_EMOJIS } = require('./roomManager');

const manager = new RoomManager();

// Simple abuse guards: N actions per window, per socket.
const chatLimiter = new RateLimiter(8, 10_000); // 8 messages / 10s
const reactionLimiter = new RateLimiter(15, 10_000); // 15 reactions / 10s
const queueAddLimiter = new RateLimiter(10, 30_000); // 10 songs / 30s

function sanitizeName(name) {
  return String(name || 'Guest').trim().slice(0, 24) || 'Guest';
}

function broadcastState(io, room) {
  io.to(room.code).emit('room:state', room.publicState());
}

function broadcastParticipants(io, room) {
  io.to(room.code).emit('participants:update', [...room.participants.values()]);
}

function attachSocketHandlers(io) {
  io.on('connection', (socket) => {
    // ---------- ROOM CREATE ----------
    socket.on('room:create', ({ name, hostName, password, requireApproval } = {}, cb) => {
      const room = manager.createRoom({
        name,
        hostSocketId: socket.id,
        hostName: sanitizeName(hostName),
        password,
        requireApproval,
      });
      socket.join(room.code);
      cb && cb({ ok: true, room: room.publicState(), you: room.participants.get(socket.id) });
    });

    // ---------- ROOM JOIN ----------
    socket.on('room:join', ({ code, name, password } = {}, cb) => {
      const room = manager.getRoom(code);
      if (!room) return cb && cb({ ok: false, error: 'Room not found' });
      if (!room.checkPassword(password)) return cb && cb({ ok: false, error: 'Incorrect password' });

      const cleanName = sanitizeName(name);
      const dupNameCount = [...room.participants.values()].filter((p) => p.name === cleanName).length;
      const finalName = dupNameCount ? `${cleanName} (${dupNameCount + 1})` : cleanName;

      if (room.requireApproval) {
        const reqId = manager.newId();
        room.pending.set(reqId, { id: reqId, name: finalName, socketId: socket.id });
        io.to(room.hostId).emit('room:joinRequest', { reqId, name: finalName });
        return cb && cb({ ok: true, pending: true });
      }

      socket.join(room.code);
      manager.addParticipant(room, socket.id, finalName, 'guest');
      broadcastParticipants(io, room);
      broadcastState(io, room);
      cb && cb({ ok: true, room: room.publicState(), you: room.participants.get(socket.id) });
    });

    // Re-fetch full state for a socket that is already part of a room (e.g. host navigating from create -> room page).
    socket.on('room:sync', (code, cb) => {
      const room = manager.getRoom(code);
      if (room && room.participants.has(socket.id)) {
        return cb && cb({ ok: true, room: room.publicState(), you: room.participants.get(socket.id) });
      }
      cb && cb({ ok: false });
    });

    socket.on('room:joinApprove', ({ reqId, approve } = {}) => {
      const room = manager.getRoomBySocket(socket.id);
      if (!room || !room.isHost(socket.id)) return;
      const req = room.pending.get(reqId);
      if (!req) return;
      room.pending.delete(reqId);
      const targetSocket = io.sockets.sockets.get(req.socketId);
      if (!targetSocket) return;

      if (approve) {
        targetSocket.join(room.code);
        manager.addParticipant(room, req.socketId, req.name, 'guest');
        targetSocket.emit('room:joinResult', { ok: true, room: room.publicState(), you: room.participants.get(req.socketId) });
        broadcastParticipants(io, room);
        broadcastState(io, room);
      } else {
        targetSocket.emit('room:joinResult', { ok: false, error: 'Host denied your request to join' });
      }
    });

    // ---------- PLAYBACK CONTROL ----------
    socket.on('playback:play', () => withControl(socket, (room) => {
      room.playback = { ...room.playback, isPlaying: true, updatedAt: Date.now() };
      broadcastState(io, room);
    }));

    socket.on('playback:pause', () => withControl(socket, (room) => {
      const elapsed = room.playback.isPlaying ? (Date.now() - room.playback.updatedAt) / 1000 : 0;
      room.playback = { ...room.playback, isPlaying: false, position: room.playback.position + elapsed, updatedAt: Date.now() };
      broadcastState(io, room);
    }));

    socket.on('playback:seek', (position) => withControl(socket, (room) => {
      room.playback = { ...room.playback, position: Number(position) || 0, updatedAt: Date.now() };
      broadcastState(io, room);
    }));

    socket.on('playback:next', () => withControl(socket, (room) => {
      advanceTrack(room, 1);
      room.skipVotes.clear();
      broadcastState(io, room);
    }));

    socket.on('playback:prev', () => withControl(socket, (room) => {
      advanceTrack(room, -1);
      room.skipVotes.clear();
      broadcastState(io, room);
    }));

    socket.on('playback:shuffle', (enabled) => withControl(socket, (room) => {
      room.shuffle = !!enabled;
      broadcastState(io, room);
    }));

    socket.on('playback:repeat', (mode) => withControl(socket, (room) => {
      if (['off', 'one', 'all'].includes(mode)) room.repeatMode = mode;
      broadcastState(io, room);
    }));

    // ---------- QUEUE ----------
    socket.on('queue:add', (payload, cb) => {
      const room = manager.getRoomBySocket(socket.id);
      const track = payload && payload.track ? payload.track : payload;
      if (!room || !track) return cb && cb({ ok: false, error: 'Not in a room' });

      if (!queueAddLimiter.allow(socket.id)) {
        return cb && cb({ ok: false, error: 'Slow down — too many songs added recently.' });
      }

      const isDuplicate = room.queue.some((t) => t.type === track.type && t.source === track.source);
      if (isDuplicate && !payload?.force) {
        return cb && cb({ ok: false, duplicate: true, error: 'This song is already in the queue.' });
      }

      const participant = room.participants.get(socket.id);
      const item = {
        id: manager.newId(),
        title: String(track.title || 'Untitled').slice(0, 200),
        artist: track.artist ? String(track.artist).slice(0, 120) : '',
        thumbnail: track.thumbnail || '',
        type: track.type, // youtube | url | upload
        source: track.source,
        duration: Number(track.duration) || 0,
        addedBy: socket.id,
        addedByName: participant ? participant.name : 'Guest',
      };

      const insertAt = payload && payload.insertAt === 'next' && room.currentIndex >= 0 ? room.currentIndex + 1 : room.queue.length;
      room.queue.splice(insertAt, 0, item);
      if (insertAt <= room.currentIndex) room.currentIndex += 1;
      if (room.currentIndex === -1) {
        room.currentIndex = 0;
        room.playback = { isPlaying: true, position: 0, updatedAt: Date.now(), rate: 1 };
      }
      broadcastState(io, room);
      cb && cb({ ok: true });
    });

    socket.on('queue:remove', (trackId) => withControl(socket, (room) => {
      const idx = room.queue.findIndex((t) => t.id === trackId);
      if (idx === -1) return;
      room.queue.splice(idx, 1);
      if (idx < room.currentIndex) room.currentIndex -= 1;
      else if (idx === room.currentIndex) room.currentIndex = Math.min(room.currentIndex, room.queue.length - 1);
      broadcastState(io, room);
    }));

    socket.on('queue:reorder', ({ fromIndex, toIndex } = {}) => withControl(socket, (room) => {
      if (fromIndex < 0 || fromIndex >= room.queue.length || toIndex < 0 || toIndex >= room.queue.length) return;
      const [item] = room.queue.splice(fromIndex, 1);
      room.queue.splice(toIndex, 0, item);
      if (room.currentIndex === fromIndex) room.currentIndex = toIndex;
      broadcastState(io, room);
    }));

    socket.on('queue:jump', (index) => withControl(socket, (room) => {
      if (index < 0 || index >= room.queue.length) return;
      const prev = room.currentTrack();
      if (prev && index !== room.currentIndex) room.history.push({ ...prev, playedAt: Date.now() });
      room.currentIndex = index;
      room.playback = { isPlaying: true, position: 0, updatedAt: Date.now(), rate: 1 };
      room.skipVotes.clear();
      broadcastState(io, room);
    }));

    // ---------- VOTE TO SKIP ----------
    socket.on('queue:voteSkip', () => {
      const room = manager.getRoomBySocket(socket.id);
      if (!room) return;
      room.skipVotes.add(socket.id);
      if (room.skipVotes.size >= room.neededSkipVotes()) {
        advanceTrack(room, 1);
        room.skipVotes.clear();
      }
      broadcastState(io, room);
    });

    // ---------- CHAT & REACTIONS ----------
    socket.on('chat:message', (text) => {
      const room = manager.getRoomBySocket(socket.id);
      if (!room) return;
      if (!chatLimiter.allow(socket.id)) {
        return socket.emit('rate:limited', { scope: 'chat', message: 'You are sending messages too fast.' });
      }
      const participant = room.participants.get(socket.id);
      if (!text || !String(text).trim()) return;
      const msg = {
        id: manager.newId(),
        userId: socket.id,
        name: participant ? participant.name : 'Guest',
        avatar: participant ? participant.avatar : '🙂',
        text: String(text).slice(0, 500),
        ts: Date.now(),
      };
      room.chat.push(msg);
      if (room.chat.length > 200) room.chat.shift();
      io.to(room.code).emit('chat:message', msg);
    });

    socket.on('reaction:send', (emoji) => {
      const room = manager.getRoomBySocket(socket.id);
      if (!room) return;
      if (!reactionLimiter.allow(socket.id)) {
        return socket.emit('rate:limited', { scope: 'reaction', message: 'Slow down with the reactions!' });
      }
      const participant = room.participants.get(socket.id);
      const allowed = ['❤️', '🔥', '😂', '👏', '🎉', '😮', '💃', '👍'];
      if (!allowed.includes(emoji)) return;
      io.to(room.code).emit('reaction:show', { emoji, name: participant ? participant.name : 'Guest', id: manager.newId() });
    });

    // ---------- HOST / ROLE MANAGEMENT ----------
    socket.on('host:kick', (targetId) => withHost(socket, (room) => {
      const targetSocket = io.sockets.sockets.get(targetId);
      if (targetSocket) {
        targetSocket.emit('room:kicked');
        targetSocket.leave(room.code);
      }
      manager.removeParticipant(targetId);
      broadcastParticipants(io, room);
      broadcastState(io, room);
    }));

    socket.on('host:setCoDJ', ({ targetId, enabled } = {}) => withHost(socket, (room) => {
      const p = room.participants.get(targetId);
      if (!p || p.role === 'host') return;
      p.role = enabled ? 'codj' : 'guest';
      broadcastParticipants(io, room);
      broadcastState(io, room);
    }));

    socket.on('host:transfer', (targetId) => withHost(socket, (room) => {
      const target = room.participants.get(targetId);
      const current = room.participants.get(socket.id);
      if (!target) return;
      room.hostId = targetId;
      target.role = 'host';
      if (current) current.role = 'codj';
      broadcastParticipants(io, room);
      broadcastState(io, room);
    }));

    socket.on('user:rename', (name) => {
      const room = manager.getRoomBySocket(socket.id);
      if (!room) return;
      const p = room.participants.get(socket.id);
      if (!p) return;
      p.name = sanitizeName(name);
      broadcastParticipants(io, room);
      broadcastState(io, room);
    });

    socket.on('user:setAvatar', (avatar) => {
      const room = manager.getRoomBySocket(socket.id);
      if (!room) return;
      const p = room.participants.get(socket.id);
      if (!p || !AVATAR_EMOJIS.includes(avatar)) return;
      p.avatar = avatar;
      broadcastParticipants(io, room);
      broadcastState(io, room);
    });

    // ---------- LEAVE / DISCONNECT ----------
    socket.on('room:leave', () => handleLeave(io, socket));
    socket.on('disconnect', () => handleLeave(io, socket));

    // ---------- helpers bound to this socket ----------
    function withControl(sock, fn) {
      const room = manager.getRoomBySocket(sock.id);
      if (!room || !room.canControl(sock.id)) return;
      fn(room);
    }

    function withHost(sock, fn) {
      const room = manager.getRoomBySocket(sock.id);
      if (!room || !room.isHost(sock.id)) return;
      fn(room);
    }
  });
}

function advanceTrack(room, direction) {
  const prev = room.currentTrack();
  if (prev) room.history.push({ ...prev, playedAt: Date.now() });

  if (room.queue.length === 0) {
    room.currentIndex = -1;
    return;
  }
  if (room.shuffle) {
    if (room.queue.length === 1) {
      room.currentIndex = 0;
    } else {
      let next;
      do {
        next = Math.floor(Math.random() * room.queue.length);
      } while (next === room.currentIndex);
      room.currentIndex = next;
    }
  } else {
    let next = room.currentIndex + direction;
    if (next >= room.queue.length) {
      next = room.repeatMode === 'all' ? 0 : room.queue.length - 1;
    }
    if (next < 0) next = 0;
    room.currentIndex = next;
  }
  room.playback = { isPlaying: true, position: 0, updatedAt: Date.now(), rate: 1 };
}

function handleLeave(io, socket) {
  const existing = manager.getRoomBySocket(socket.id);
  if (!existing) return;
  const code = existing.code;
  const updated = manager.removeParticipant(socket.id);
  socket.leave(code);
  if (updated) {
    broadcastParticipants(io, updated);
    broadcastState(io, updated);
  }
}

module.exports = { attachSocketHandlers, manager };
