import { useEffect, useRef, useState } from 'react';
import YouTube from 'react-youtube';
import { SERVER_URL } from '../api.js';

const DRIFT_THRESHOLD = 1.2; // seconds of drift tolerated before correcting

function expectedPosition(playback) {
  if (!playback) return 0;
  if (!playback.isPlaying) return playback.position;
  return playback.position + (Date.now() - playback.updatedAt) / 1000;
}

export default function Player({ room, socket, canControl, onVoteSkip, hasVoted }) {
  const track = room.currentIndex >= 0 ? room.queue[room.currentIndex] : null;
  const ytRef = useRef(null);
  const audioRef = useRef(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [displayTime, setDisplayTime] = useState(0);

  // ---- keep displayed progress bar ticking locally ----
  useEffect(() => {
    const id = setInterval(() => setDisplayTime(expectedPosition(room.playback)), 500);
    return () => clearInterval(id);
  }, [room.playback]);

  // ---- sync YouTube player ----
  useEffect(() => {
    const player = ytRef.current?.internalPlayer;
    if (!track || track.type !== 'youtube' || !player) return;
    let cancelled = false;

    (async () => {
      try {
        const target = expectedPosition(room.playback);
        const current = await player.getCurrentTime().catch(() => 0);
        if (cancelled) return;
        if (Math.abs(current - target) > DRIFT_THRESHOLD) {
          player.seekTo(target, true);
        }
        if (room.playback.isPlaying) {
          player.playVideo();
        } else {
          player.pauseVideo();
        }
      } catch {
        /* player not ready yet */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [room.playback, track]);

  // ---- sync HTML5 audio player ----
  useEffect(() => {
    const audio = audioRef.current;
    if (!track || track.type === 'youtube' || !audio) return;
    const target = expectedPosition(room.playback);
    if (Math.abs(audio.currentTime - target) > DRIFT_THRESHOLD) {
      audio.currentTime = target;
    }
    if (room.playback.isPlaying) {
      audio.play().catch(() => setNeedsTap(true));
    } else {
      audio.pause();
    }
  }, [room.playback, track]);

  function emitIfControl(event, payload) {
    if (!canControl) return;
    socket.emit(event, payload);
  }

  function togglePlay() {
    emitIfControl(room.playback.isPlaying ? 'playback:pause' : 'playback:play');
  }

  function seekTo(seconds) {
    emitIfControl('playback:seek', seconds);
  }

  const duration = track?.duration || 0;

  return (
    <div className="player">
      {track ? (
        <>
          <div className="now-playing-art">
            {track.thumbnail ? <img src={track.thumbnail} alt="" /> : <div className="art-fallback">🎵</div>}
          </div>

          {track.type === 'youtube' && (
            <div className="yt-embed">
              <YouTube
                ref={ytRef}
                videoId={track.source}
                opts={{ width: '100%', height: '220', playerVars: { controls: 0, disablekb: 1, modestbranding: 1 } }}
                onEnd={() => canControl && socket.emit('playback:next')}
              />
            </div>
          )}

          {track.type !== 'youtube' && (
            <audio
              ref={audioRef}
              src={track.type === 'upload' ? `${SERVER_URL}${track.source}` : track.source}
              onEnded={() => canControl && socket.emit('playback:next')}
              onClick={() => setNeedsTap(false)}
            />
          )}

          {needsTap && (
            <button className="btn tap-overlay" onClick={() => { audioRef.current?.play(); setNeedsTap(false); }}>
              🔊 Tap to enable audio
            </button>
          )}

          <div className="track-meta">
            <div className="track-title">{track.title}</div>
            <div className="track-artist">{track.artist} · added by {track.addedByName}</div>
          </div>

          <div className="seek-row">
            <span className="time">{formatTime(displayTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={1}
              value={Math.min(displayTime, duration || 100)}
              disabled={!canControl}
              onChange={(e) => seekTo(Number(e.target.value))}
            />
            <span className="time">{formatTime(duration)}</span>
          </div>

          <div className="controls-row">
            <button className="icon-btn" disabled={!canControl} onClick={() => emitIfControl('playback:prev')} title="Previous">⏮</button>
            <button className="icon-btn play" onClick={togglePlay} disabled={!canControl} title="Play/Pause">
              {room.playback.isPlaying ? '⏸' : '▶️'}
            </button>
            <button className="icon-btn" disabled={!canControl} onClick={() => emitIfControl('playback:next')} title="Next">⏭</button>
            <button
              className={`icon-btn ${room.shuffle ? 'active' : ''}`}
              disabled={!canControl}
              onClick={() => emitIfControl('playback:shuffle', !room.shuffle)}
              title="Shuffle"
            >
              🔀
            </button>
            <button
              className={`icon-btn ${room.repeatMode !== 'off' ? 'active' : ''}`}
              disabled={!canControl}
              onClick={() => emitIfControl('playback:repeat', room.repeatMode === 'off' ? 'all' : room.repeatMode === 'all' ? 'one' : 'off')}
              title="Repeat"
            >
              {room.repeatMode === 'one' ? '🔂' : '🔁'}
            </button>
          </div>

          {!canControl && (
            <button className="btn vote-skip" disabled={hasVoted} onClick={onVoteSkip}>
              {hasVoted ? `Voted to skip (${room.skipVotes}/${room.neededSkipVotes})` : `👎 Vote to skip (${room.skipVotes}/${room.neededSkipVotes})`}
            </button>
          )}
        </>
      ) : (
        <div className="empty-player">
          <p>No track playing yet.</p>
          <p className="muted">Add a song from the queue panel to get the party started 🎶</p>
        </div>
      )}
    </div>
  );
}

function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
