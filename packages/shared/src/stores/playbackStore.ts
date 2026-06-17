import { create } from 'zustand';
import { PlaybackState } from '../types';

interface PlaybackStore extends PlaybackState {
  set: (state: Partial<PlaybackState>) => void;
  reset: () => void;
}

const initial: PlaybackState = {
  trackId: null,
  source: null,
  trackUrl: null,
  trackTitle: null,
  positionAtStartMs: 0,
  startedAtServerTime: 0,
  isPlaying: false,
};

export const usePlaybackStore = create<PlaybackStore>((set) => ({
  ...initial,
  set: (state) => set(state),
  reset: () => set(initial),
}));
