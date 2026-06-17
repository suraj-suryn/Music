import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom, useRoomStore, useAuthStore, useQueueStore, usePlaybackStore } from '@groovesync/shared';
import PlayerPanel from '../components/Player/PlayerPanel';
import QueuePanel from '../components/Queue/QueuePanel';
import MembersPanel from '../components/Members/MembersPanel';
import styles from './Room.module.css';

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentRoom, fetchRoom } = useRoomStore();
  const playback = usePlaybackStore();

  // Connect socket and listen to room events
  useRoom(id);

  useEffect(() => {
    if (id) fetchRoom(id);
  }, [id]);

  const myRole = currentRoom?.members.find((m) => m.userId === user?.id)?.role;
  const canControl = myRole === 'admin' || myRole === 'dj';

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button className="btn-secondary" onClick={() => navigate('/')}>← Back</button>
        <h1>{currentRoom?.name || 'Loading...'}</h1>
        <span className={styles.roleTag}>{myRole}</span>
      </header>

      <div className={styles.layout}>
        {/* Centre: Player */}
        <main className={styles.center}>
          <PlayerPanel canControl={canControl} />
        </main>

        {/* Right sidebar */}
        <aside className={styles.sidebar}>
          <QueuePanel canControl={canControl} />
          <MembersPanel roomId={id || ''} myRole={myRole || 'listener'} />
        </aside>
      </div>
    </div>
  );
}
