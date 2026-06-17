import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore, useRoomStore } from '@groovesync/shared';

export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const { user } = useAuthStore();
  const { joinByToken } = useRoomStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) { navigate('/'); return; }
    if (!user) { navigate(`/login?next=/join/${token}`); return; }

    joinByToken(token).then((room) => {
      if (room) navigate(`/room/${room._id}`);
      else navigate('/');
    });
  }, [token, user]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--text-muted)' }}>Joining room...</p>
    </div>
  );
}
