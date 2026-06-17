import { useEffect } from 'react';
import { getSocket, connectSocket } from '../utils/socketClient';
import { startClockSync, stopClockSync } from '../utils/clockSync';
import { useAuthStore } from '../stores/authStore';
import { useRoomStore } from '../stores/roomStore';
import { useQueueStore } from '../stores/queueStore';
import { usePlaybackStore } from '../stores/playbackStore';
import type {
  RoomStateEvent, PlaybackStateEvent, TrackChangeEvent,
  QueueUpdateEvent, MemberUpdateEvent, RoleChangeEvent,
} from '../types';

export function useRoom(roomId: string | undefined) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id);
  const { updateMembers, setMemberOnline } = useRoomStore();
  const setQueue = useQueueStore((s) => s.setQueue);
  const setPlayback = usePlaybackStore((s) => s.set);

  useEffect(() => {
    if (!roomId || !accessToken) return;

    const socket = connectSocket(accessToken);
    startClockSync();

    socket.on('connect', () => {
      socket.emit('JOIN_ROOM', roomId);
    });

    socket.on('ROOM_STATE', (data: RoomStateEvent) => {
      updateMembers(data.members);
      setQueue(data.queue);
      if (data.playback) setPlayback(data.playback);
    });

    socket.on('PLAYBACK_STATE', (data: PlaybackStateEvent) => {
      setPlayback({
        isPlaying: data.isPlaying,
        positionAtStartMs: data.positionMs,
        startedAtServerTime: data.executeAt ?? Date.now(),
      });
    });

    socket.on('TRACK_CHANGE', (data: TrackChangeEvent) => {
      setPlayback({
        trackId: data.track.id,
        source: data.track.source,
        trackUrl: data.track.url,
        trackTitle: data.track.title,
        positionAtStartMs: 0,
        startedAtServerTime: data.executeAt,
        isPlaying: true,
      });
    });

    socket.on('QUEUE_UPDATE', (data: QueueUpdateEvent) => {
      setQueue(data.queue);
    });

    socket.on('MEMBER_UPDATE', (data: MemberUpdateEvent) => {
      updateMembers(data.members);
    });

    socket.on('ROLE_CHANGE', (_data: RoleChangeEvent) => {
      // Room store already updated via MEMBER_UPDATE
    });

    socket.on('MEMBER_ONLINE', (data: { userId: string; online: boolean }) => {
      setMemberOnline(data.userId, data.online);
    });

    return () => {
      socket.emit('LEAVE_ROOM');
      socket.off('connect');
      socket.off('ROOM_STATE');
      socket.off('PLAYBACK_STATE');
      socket.off('TRACK_CHANGE');
      socket.off('QUEUE_UPDATE');
      socket.off('MEMBER_UPDATE');
      socket.off('ROLE_CHANGE');
      socket.off('MEMBER_ONLINE');
      stopClockSync();
    };
  }, [roomId, accessToken]);
}
