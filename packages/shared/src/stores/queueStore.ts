import { create } from 'zustand';
import { Track } from '../types';

interface QueueStore {
  queue: Track[];
  setQueue: (tracks: Track[]) => void;
  addTrack: (track: Track) => void;
  removeTrack: (trackId: string) => void;
  clear: () => void;
}

export const useQueueStore = create<QueueStore>((set) => ({
  queue: [],
  setQueue: (tracks) => set({ queue: tracks }),
  addTrack: (track) => set((s) => ({ queue: [...s.queue, track] })),
  removeTrack: (id) => set((s) => ({ queue: s.queue.filter((t) => t.id !== id) })),
  clear: () => set({ queue: [] }),
}));
