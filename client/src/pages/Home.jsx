import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSocket } from '../socket.js';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function Home() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('create'); // create | join
  const [displayName, setDisplayName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [password, setPassword] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);

  function handleCreate(e) {
    e.preventDefault();
    if (!displayName.trim()) return setError('Enter your name');
    setError('');
    setBusy(true);
    const socket = getSocket();
    socket.emit(
      'room:create',
      { name: roomName, hostName: displayName, password, requireApproval },
      (res) => {
        setBusy(false);
        if (!res.ok) return setError(res.error || 'Could not create room');
        sessionStorage.setItem('musicroom:name', displayName);
        navigate(`/room/${res.room.code}`);
      }
    );
  }

  function handleJoin(e) {
    e.preventDefault();
    if (!displayName.trim()) return setError('Enter your name');
    if (!joinCode.trim()) return setError('Enter a room code');
    setError('');
    setBusy(true);
    const socket = getSocket();
    socket.emit(
      'room:join',
      { code: joinCode.trim().toUpperCase(), name: displayName, password: joinPassword },
      (res) => {
        setBusy(false);
        if (!res.ok) return setError(res.error || 'Could not join room');
        sessionStorage.setItem('musicroom:name', displayName);
        if (res.pending) {
          setPendingApproval(true);
          socket.once('room:joinResult', (result) => {
            if (result.ok) navigate(`/room/${joinCode.trim().toUpperCase()}`);
            else {
              setPendingApproval(false);
              setError(result.error);
            }
          });
        } else {
          navigate(`/room/${joinCode.trim().toUpperCase()}`);
        }
      }
    );
  }

  return (
    <div className="page home-page">
      <div className="theme-toggle-corner"><ThemeToggle /></div>
      <div className="home-card">
        <h1 className="brand">🎧 SyncTunes</h1>
        <p className="tagline">Create a room, share the link, and listen together — perfectly in sync.</p>

        <div className="tabs">
          <button className={mode === 'create' ? 'tab active' : 'tab'} onClick={() => setMode('create')}>
            Create Room
          </button>
          <button className={mode === 'join' ? 'tab active' : 'tab'} onClick={() => setMode('join')}>
            Join Room
          </button>
        </div>

        {pendingApproval ? (
          <div className="pending-box">
            <div className="spinner" />
            <p>Waiting for the host to approve your request to join…</p>
          </div>
        ) : mode === 'create' ? (
          <form onSubmit={handleCreate} className="form">
            <label>Your name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Alex" maxLength={24} />

            <label>Room name (optional)</label>
            <input value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="Friday Night Vibes" maxLength={40} />

            <label>Password (optional)</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave blank for none" />

            <label className="checkbox-row">
              <input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} />
              Require host approval to join
            </label>

            {error && <div className="error-text">{error}</div>}
            <button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create Room'}</button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="form">
            <label>Your name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Sam" maxLength={24} />

            <label>Room code</label>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
              style={{ letterSpacing: '0.2em', textTransform: 'uppercase' }}
            />

            <label>Password (if required)</label>
            <input type="password" value={joinPassword} onChange={(e) => setJoinPassword(e.target.value)} />

            {error && <div className="error-text">{error}</div>}
            <button className="btn primary" disabled={busy}>{busy ? 'Joining…' : 'Join Room'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
