/** Unified player interface — all positions in milliseconds */
export interface PlayerAdapter {
  play(): Promise<void>;
  pause(): Promise<void>;
  seekTo(ms: number): Promise<void>;
  getPosition(): Promise<number>; // ms
  getDuration(): Promise<number>; // ms
  setVolume(vol: number): void;    // 0–1
  onEnded(cb: () => void): void;
  destroy(): void;
}
