import { useEffect, useRef } from 'react';
import { serverNow } from '../utils/clockSync';
import { usePlaybackStore } from '../stores/playbackStore';
import type { PlayerAdapter } from '../adapters/PlayerAdapter';

const SYNC_INTERVAL_MS = 2000;
const DRIFT_THRESHOLD_SOFT_MS = 300;  // rate correction
const DRIFT_THRESHOLD_HARD_MS = 1500; // hard seek

/**
 * Runs the sync loop: compares expected player position (derived from
 * server-authoritative state) against actual reported position, and
 * corrects drift via rate adjustment or hard seek.
 */
export function usePlaybackSync(adapter: PlayerAdapter | null) {
  const isSeeking = useRef(false);
  const { isPlaying, positionAtStartMs, startedAtServerTime } = usePlaybackStore();

  useEffect(() => {
    if (!adapter || !isPlaying) return;

    const id = setInterval(async () => {
      if (isSeeking.current) return;

      const now = serverNow();
      const expectedMs = positionAtStartMs + (now - startedAtServerTime);
      const actualMs = await adapter.getPosition();
      const drift = expectedMs - actualMs;

      if (Math.abs(drift) > DRIFT_THRESHOLD_HARD_MS) {
        isSeeking.current = true;
        await adapter.seekTo(expectedMs);
        setTimeout(() => { isSeeking.current = false; }, 600);
      } else if (Math.abs(drift) > DRIFT_THRESHOLD_SOFT_MS) {
        // Soft correction via playback rate is not available on YouTube/SC iframes,
        // so we do a minimal seek here too (1–1.5s range).
        isSeeking.current = true;
        await adapter.seekTo(expectedMs);
        setTimeout(() => { isSeeking.current = false; }, 600);
      }
    }, SYNC_INTERVAL_MS);

    return () => clearInterval(id);
  }, [adapter, isPlaying, positionAtStartMs, startedAtServerTime]);
}
