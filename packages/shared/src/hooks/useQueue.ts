import { getSocket } from '../utils/socketClient';
import { Track } from '../types';

export function useQueue() {
  const socket = getSocket();

  const addTrack = (track: Omit<Track, 'addedBy' | 'addedAt'>) => {
    socket.emit('QUEUE_ADD', track);
  };

  const removeTrack = (trackId: string) => {
    socket.emit('QUEUE_REMOVE', trackId);
  };

  return { addTrack, removeTrack };
}
