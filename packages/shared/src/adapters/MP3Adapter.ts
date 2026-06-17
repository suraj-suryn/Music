import { PlayerAdapter } from './PlayerAdapter';

/**
 * HTML5 <audio> element adapter for uploaded MP3s.
 * Used on web; React Native uses react-native-track-player instead.
 */
export class MP3Adapter implements PlayerAdapter {
  private audio: HTMLAudioElement;
  private endedCallback: (() => void) | null = null;

  constructor(audio: HTMLAudioElement) {
    this.audio = audio;
    this.audio.addEventListener('ended', () => {
      if (this.endedCallback) this.endedCallback();
    });
  }

  async play() {
    await this.audio.play();
  }

  async pause() {
    this.audio.pause();
  }

  async seekTo(ms: number) {
    this.audio.currentTime = ms / 1000;
  }

  async getPosition(): Promise<number> {
    return this.audio.currentTime * 1000;
  }

  async getDuration(): Promise<number> {
    return (this.audio.duration || 0) * 1000;
  }

  setVolume(vol: number) {
    this.audio.volume = Math.max(0, Math.min(1, vol));
  }

  onEnded(cb: () => void) {
    this.endedCallback = cb;
  }

  destroy() {
    this.audio.pause();
    this.audio.src = '';
  }
}
