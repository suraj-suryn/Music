import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  usePlaybackStore, useQueueStore, getSocket,
  YouTubeAdapter, SoundCloudAdapter, MP3Adapter,
  usePlaybackSync,
} from '@groovesync/shared';
import type { PlayerAdapter } from '@groovesync/shared';
import styles from './PlayerPanel.module.css';
import AddTrackForm from './AddTrackForm';

interface Props {
  canControl: boolean;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
    SC: any;
  }
}

export default function PlayerPanel({ canControl }: Props) {
  const playback = usePlaybackStore();
  const queue = useQueueStore((s) => s.queue);
  const socket = getSocket();

  const adapterRef = useRef<PlayerAdapter | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytReadyRef = useRef(false);

  const [volume, setVolume] = useState(0.8);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Hook up sync loop to current adapter
  usePlaybackSync(adapterRef.current);

  // Load YouTube IFrame API once
  useEffect(() => {
    if (window.YT?.Player) { ytReadyRef.current = true; return; }
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = () => { ytReadyRef.current = true; };
  }, []);

  // When track changes, rebuild the adapter
  useEffect(() => {
    if (!playback.trackUrl || !playback.source) return;

    adapterRef.current?.destroy();
    adapterRef.current = null;

    if (playback.source === 'youtube') {
      setupYouTube(playback.trackId!);
    } else if (playback.source === 'soundcloud') {
      setupSoundCloud(playback.trackUrl!);
    } else if (playback.source === 'upload') {
      setupMP3(playback.trackUrl!);
    }
  }, [playback.trackId, playback.source]);

  // React to playback state changes
  useEffect(() => {
    const adapter = adapterRef.current;
    if (!adapter || !hasInteracted) return;
    if (playback.isPlaying) {
      const delay = Math.max(0, (playback.startedAtServerTime - Date.now()));
      setTimeout(() => {
        adapter.seekTo(playback.positionAtStartMs).then(() => adapter.play());
      }, delay);
    } else {
      adapter.pause();
    }
  }, [playback.isPlaying, playback.positionAtStartMs, playback.startedAtServerTime, hasInteracted]);

  const setupYouTube = (videoId: string) => {
    if (!ytReadyRef.current) {
      setTimeout(() => setupYouTube(videoId), 500);
      return;
    }
    if (ytPlayerRef.current) {
      ytPlayerRef.current.loadVideoById(videoId);
      adapterRef.current = new YouTubeAdapter(ytPlayerRef.current);
      return;
    }
    ytPlayerRef.current = new window.YT.Player('yt-player', {
      videoId,
      playerVars: { controls: 0, disablekb: 1, modestbranding: 1, rel: 0 },
      events: {
        onReady: () => {
          adapterRef.current = new YouTubeAdapter(ytPlayerRef.current);
          adapterRef.current.setVolume(volume);
          adapterRef.current.onEnded(handleTrackEnded);
        },
      },
    });
  };

  const setupSoundCloud = (url: string) => {
    const iframe = document.getElementById('sc-player') as HTMLIFrameElement;
    if (!iframe || !window.SC) return;
    iframe.src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&visual=true`;
    const widget = window.SC.Widget(iframe);
    widget.bind(window.SC.Widget.Events.READY, () => {
      adapterRef.current = new SoundCloudAdapter(widget);
      adapterRef.current.setVolume(volume);
      adapterRef.current.onEnded(handleTrackEnded);
    });
  };

  const setupMP3 = (url: string) => {
    const audio = new Audio(url);
    audio.crossOrigin = 'anonymous';
    adapterRef.current = new MP3Adapter(audio);
    adapterRef.current.setVolume(volume);
    adapterRef.current.onEnded(handleTrackEnded);
  };

  const handleTrackEnded = useCallback(() => {
    if (canControl) socket.emit('SKIP');
  }, [canControl]);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    adapterRef.current?.setVolume(val);
  };

  // User-gesture required: first interaction unlocks autoplay
  const handleJoin = () => setHasInteracted(true);

  // DJ controls
  const djPlay = () => socket.emit('PLAY', { positionMs: 0 });
  const djPause = () => socket.emit('PAUSE');
  const djSkip = () => socket.emit('SKIP');
  const djLoadTrack = (track: any) => socket.emit('LOAD_TRACK', track);

  const isYT = playback.source === 'youtube';
  const isSC = playback.source === 'soundcloud';
  const isMP3 = playback.source === 'upload';

  return (
    <div className={styles.panel}>
      {/* Now Playing */}
      <div className={styles.nowPlaying}>
        {playback.trackTitle ? (
          <>
            <div className={styles.trackTitle}>{playback.trackTitle}</div>
            <div className={styles.trackSource}>{playback.source}</div>
          </>
        ) : (
          <div className={styles.noTrack}>No track loaded — add one below</div>
        )}
      </div>

      {/* Player area */}
      <div className={styles.playerArea}>
        {/* YouTube */}
        <div style={{ display: isYT ? 'block' : 'none' }} className={styles.ytWrapper}>
          <div id="yt-player" />
        </div>

        {/* SoundCloud */}
        <div style={{ display: isSC ? 'block' : 'none' }} className={styles.scWrapper}>
          <iframe
            id="sc-player"
            width="100%" height="200"
            allow="autoplay"
            frameBorder="0"
            style={{ borderRadius: 8 }}
          />
        </div>

        {/* Upload */}
        {isMP3 && (
          <div className={styles.mp3Badge}>
            🎵 Playing: {playback.trackTitle}
          </div>
        )}

        {/* First-play gate: browser autoplay policy */}
        {!hasInteracted && playback.trackUrl && (
          <div className={styles.joinOverlay}>
            <button className="btn-primary" onClick={handleJoin} style={{ fontSize: '1.1rem', padding: '14px 32px' }}>
              ▶ Tap to Start Listening
            </button>
            <p>Required by browser to enable audio</p>
          </div>
        )}
      </div>

      {/* Controls */}
      {canControl && (
        <div className={styles.controls}>
          <button className="btn-primary" onClick={djPlay} title="Play">▶ Play</button>
          <button className="btn-secondary" onClick={djPause} title="Pause">⏸ Pause</button>
          <button className="btn-secondary" onClick={djSkip} title="Skip">⏭ Skip</button>
        </div>
      )}

      {/* Volume */}
      <div className={styles.volume}>
        <span>🔉</span>
        <input
          type="range" min="0" max="1" step="0.02"
          value={volume}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          style={{ width: 120, cursor: 'pointer' }}
        />
        <span>🔊</span>
      </div>

      {/* Add track form (for everyone) */}
      <AddTrackForm canControl={canControl} onLoadDirect={canControl ? djLoadTrack : undefined} />
    </div>
  );
}
