import React, { useState } from 'react';
import { useRoomStore, useAuthStore, getSocket } from '@groovesync/shared';
import type { Role } from '@groovesync/shared';
import styles from './MembersPanel.module.css';

interface Props {
  roomId: string;
  myRole: Role;
}

export default function MembersPanel({ roomId, myRole }: Props) {
  const { currentRoom, onlineMembers } = useRoomStore();
  const { user } = useAuthStore();
  const socket = getSocket();
  const [inviteUrl, setInviteUrl] = useState('');
  const [showInvite, setShowInvite] = useState(false);

  const members = currentRoom?.members || [];
  const isAdmin = myRole === 'admin';

  const grantDJ = (userId: string) => socket.emit('GRANT_DJ', userId);
  const revokeDJ = (userId: string) => socket.emit('REVOKE_DJ', userId);

  const getInviteLink = async () => {
    const { api } = await import('@groovesync/shared');
    try {
      const { data } = await api.post(`/rooms/${roomId}/invite`);
      const link = `${window.location.origin}/join/${data.inviteToken}`;
      setInviteUrl(link);
      setShowInvite(true);
    } catch {
      alert('Could not generate invite link');
    }
  };

  const copyInvite = () => {
    navigator.clipboard.writeText(inviteUrl);
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Members <span>({members.length})</span></h3>
        {isAdmin && (
          <button className="btn-secondary" onClick={getInviteLink} style={{ fontSize: '0.8rem', padding: '4px 10px' }}>
            + Invite
          </button>
        )}
      </div>

      {showInvite && (
        <div className={styles.inviteBox}>
          <input type="text" value={inviteUrl} readOnly />
          <button className="btn-primary" onClick={copyInvite}>Copy</button>
        </div>
      )}

      <ul className={styles.list}>
        {members.map((m) => {
          const isOnline = onlineMembers.has(m.userId);
          const isMe = m.userId === user?.id;
          return (
            <li key={m.userId} className={styles.member}>
              <div className={styles.avatar}>{m.username[0].toUpperCase()}</div>
              <div className={styles.info}>
                <div className={styles.name}>
                  {m.username} {isMe && <span className={styles.meTag}>you</span>}
                </div>
                <div className={styles.role}>{m.role}</div>
              </div>
              <div className={styles.online} title={isOnline ? 'Online' : 'Offline'}>
                <span className={isOnline ? styles.dot : styles.dotOff} />
              </div>
              {isAdmin && !isMe && (
                <div className={styles.adminActions}>
                  {m.role === 'listener' && (
                    <button className="btn-secondary" onClick={() => grantDJ(m.userId)} title="Make DJ" style={{ fontSize: '0.75rem', padding: '3px 8px' }}>
                      🎧 DJ
                    </button>
                  )}
                  {m.role === 'dj' && (
                    <button className="btn-secondary" onClick={() => revokeDJ(m.userId)} title="Remove DJ" style={{ fontSize: '0.75rem', padding: '3px 8px' }}>
                      ✕ DJ
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
