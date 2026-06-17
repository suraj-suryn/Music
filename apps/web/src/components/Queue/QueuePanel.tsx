import React from 'react';
import { useQueueStore, getSocket } from '@groovesync/shared';
import styles from './QueuePanel.module.css';

interface Props {
  canControl: boolean;
}

export default function QueuePanel({ canControl }: Props) {
  const queue = useQueueStore((s) => s.queue);
  const socket = getSocket();

  const handleRemove = (trackId: string) => {
    socket.emit('QUEUE_REMOVE', trackId);
  };

  const handleSkipTo = (track: any) => {
    socket.emit('LOAD_TRACK', track);
  };

  return (
    <div className={styles.panel}>
      <h3 className={styles.title}>Queue <span>({queue.length})</span></h3>
      {queue.length === 0 && <p className={styles.empty}>Queue is empty</p>}
      <ul className={styles.list}>
        {queue.map((track, i) => (
          <li key={track.id + i} className={styles.item}>
            <div className={styles.thumb}>
              {track.thumbnail
                ? <img src={track.thumbnail} alt="" />
                : <span>{track.source === 'youtube' ? '▶' : track.source === 'soundcloud' ? '🌊' : '🎵'}</span>
              }
            </div>
            <div className={styles.info}>
              <div className={styles.trackTitle}>{track.title}</div>
              <div className={styles.meta}>Added by {track.addedBy}</div>
            </div>
            {canControl && (
              <div className={styles.actions}>
                <button className="btn-secondary" onClick={() => handleSkipTo(track)} title="Play now">▶</button>
                <button className="btn-danger" onClick={() => handleRemove(track.id)} title="Remove">✕</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
