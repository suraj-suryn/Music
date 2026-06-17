import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useRoomStore } from '@groovesync/shared';
import styles from './Dashboard.module.css';

export default function DashboardPage() {
  const { user, logout } = useAuthStore();
  const { rooms, fetchRooms, createRoom, joinByToken } = useRoomStore();
  const navigate = useNavigate();
  const [newRoomName, setNewRoomName] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => { fetchRooms(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    setCreating(true);
    const room = await createRoom(newRoomName.trim());
    setCreating(false);
    if (room) { setNewRoomName(''); navigate(`/room/${room._id}`); }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    // Extract token from URL or use raw input
    const token = inviteLink.trim().split('/').pop() || '';
    if (!token) return;
    const room = await joinByToken(token);
    if (room) navigate(`/room/${room._id}`);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>🎵 GrooveSync</h1>
        <div className={styles.user}>
          <span>👤 {user?.username}</span>
          <button className="btn-secondary" onClick={logout}>Logout</button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.grid}>
          {/* Create Room */}
          <section className={styles.card}>
            <h2>Create a Room</h2>
            <form onSubmit={handleCreate} className={styles.form}>
              <input
                type="text" placeholder="Room name"
                value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)}
                required maxLength={64}
              />
              <button type="submit" className="btn-primary" disabled={creating}>
                {creating ? 'Creating...' : '+ Create Room'}
              </button>
            </form>
          </section>

          {/* Join via invite */}
          <section className={styles.card}>
            <h2>Join via Invite</h2>
            <form onSubmit={handleJoin} className={styles.form}>
              <input
                type="text" placeholder="Paste invite link or token"
                value={inviteLink} onChange={(e) => setInviteLink(e.target.value)}
                required
              />
              <button type="submit" className="btn-secondary">Join Room</button>
            </form>
          </section>
        </div>

        {/* My Rooms */}
        <section className={styles.roomList}>
          <h2>My Rooms</h2>
          {rooms.length === 0 && (
            <p className={styles.empty}>No rooms yet. Create one above!</p>
          )}
          <div className={styles.rooms}>
            {rooms.map((room) => (
              <button
                key={room._id}
                className={styles.roomCard}
                onClick={() => navigate(`/room/${room._id}`)}
              >
                <div className={styles.roomName}>{room.name}</div>
                <div className={styles.roomMeta}>{room.members.length} member{room.members.length !== 1 ? 's' : ''}</div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
