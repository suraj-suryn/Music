import { PlayerAdapter } from './PlayerAdapter';

/**
 * SoundCloud Widget API adapter.
 * Receives the SC.Widget instance — note: all SC positions are in milliseconds already.
 */
export class SoundCloudAdapter implements PlayerAdapter {
  private widget: any; // SC.Widget
  private cachedPosition = 0;
  private cachedAt = 0;
  private endedCallback: (() => void) | null = null;

  constructor(widget: any) {
    this.widget = widget;

    widget.bind('playProgress', (data: { currentPosition: number }) => {
      this.cachedPosition = data.currentPosition;
      this.cachedAt = Date.now();
    });

    widget.bind('finish', () => {
      if (this.endedCallback) this.endedCallback();
    });
  }

  async play() {
    this.widget.play();
  }

  async pause() {
    this.widget.pause();
  }

  async seekTo(ms: number) {
    this.widget.seekTo(ms);
    this.cachedPosition = ms;
    this.cachedAt = Date.now();
  }

  async getPosition(): Promise<number> {
    // Extrapolate from last known position to reduce async lag
    if (this.cachedAt) {
      return this.cachedPosition + (Date.now() - this.cachedAt);
    }
    return new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(this.cachedPosition), 500);
      this.widget.getPosition((ms: number) => {
        clearTimeout(timeout);
        this.cachedPosition = ms;
        this.cachedAt = Date.now();
        resolve(ms);
      });
    });
  }

  async getDuration(): Promise<number> {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(0), 500);
      this.widget.getDuration((ms: number) => {
        clearTimeout(timeout);
        resolve(ms);
      });
    });
  }

  setVolume(vol: number) {
    this.widget.setVolume(Math.round(vol * 100));
  }

  onEnded(cb: () => void) {
    this.endedCallback = cb;
  }

  destroy() {
    try { this.widget.unbind('playProgress'); this.widget.unbind('finish'); } catch {}
  }
}
