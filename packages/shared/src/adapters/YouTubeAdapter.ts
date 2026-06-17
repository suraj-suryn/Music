import { PlayerAdapter } from './PlayerAdapter';

/**
 * YouTube IFrame API adapter.
 * The YT.Player instance must be created by the component and passed in.
 * All positions converted to/from seconds (YouTube API uses seconds).
 */
export class YouTubeAdapter implements PlayerAdapter {
  private player: any; // YT.Player
  private endedCallback: (() => void) | null = null;

  constructor(player: any) {
    this.player = player;
    // Listen for video end
    this.player.addEventListener('onStateChange', (event: any) => {
      if (event.data === 0 && this.endedCallback) {
        this.endedCallback();
      }
    });
  }

  async play() {
    this.player.playVideo();
  }

  async pause() {
    this.player.pauseVideo();
  }

  async seekTo(ms: number) {
    this.player.seekTo(ms / 1000, true);
  }

  async getPosition(): Promise<number> {
    return (this.player.getCurrentTime?.() ?? 0) * 1000;
  }

  async getDuration(): Promise<number> {
    return (this.player.getDuration?.() ?? 0) * 1000;
  }

  setVolume(vol: number) {
    this.player.setVolume(Math.round(vol * 100));
  }

  onEnded(cb: () => void) {
    this.endedCallback = cb;
  }

  destroy() {
    try { this.player.destroy(); } catch {}
  }
}
