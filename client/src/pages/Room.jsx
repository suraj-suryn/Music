import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSocket } from '../socket.js';
import Player from '../components/Player.jsx';
import Queue from '../components/Queue.jsx';
import Chat from '../components/Chat.jsx';
import Participants from '../components/Participants.jsx';
import Reactions from '../components/Reactions.jsx';
import InvitePanel from '../components/InvitePanel.jsx';
import JoinApprovalModal from '../components/JoinApprovalModal.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const AVATAR_CHOICES = ['🦄', '🐯', '🐸', '🦊', '🐼', '🐨', '🦁', '🐵', '🐙', '🦋', '🐳', '🦉', '🐧', '🦖', '🐝', '🌟'];

export default function Room() {
  const { code } = useParams();
  const navigate = useNavigate();
  const socket = getSocket();

  const [room, setRoom] = useState(null);
  const [you, setYou] = useState(null);
  const [joinError, setJoinError] = useState('');
  const [needsGate, setNeedsGate] = useState(false);
  const [gateName, setGateName] = useState(sessionStorage.getItem('musicroom:name') || '');
  const [gatePassword, setGatePassword] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [gatePending, setGatePending] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]);
  const [mobileTab, setMobileTab] = useState('player'); // player | queue | chat | people
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [pickingAvatar, setPickingAvatar] = useState(false);

  const tryJoin = useCallback((password) => {
    setGateBusy(true);
    setJoinError('');
    socket.emit('room:join', { code, name: gateName, password }, (res) => {
      setGateBusy(false);
      if (!res.ok) {
        setJoinError(res.error);
        return;
      }
      sessionStorage.setItem('musicroom:name', gateName);
      if (res.pending) {
        setGatePending(true);
        socket.once('room:joinResult', (result) => {
          if (result.ok) {
            setRoom(result.room);
            setYou(result.you);
            setNeedsGate(false);
            setGatePending(false);
          } else {
            setGatePending(false);
            setJoinError(result.error);
          }
        });
      } else {
        setRoom(res.room);
        setYou(res.you);
        setNeedsGate(false);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, gateName, socket]);

  useEffect(() => {
    socket.emit('room:sync', code, (res) => {
      if (res && res.ok) {
        setRoom(res.room);
        setYou(res.you);
      } else {
        setNeedsGate(true);
      }
    });

    function onState(state) {
      setRoom(state);
    }
    function onParticipants() {
      // room:state already includes participants; nothing extra needed here
    }
    function onJoinRequest(req) {
      setJoinRequests((prev) => [...prev, req]);
    }
    function onKicked() {
      alert('You were removed from the room by the host.');
      navigate('/');
    }

    socket.on('room:state', onState);
    socket.on('participants:update', onParticipants);
    socket.on('room:joinRequest', onJoinRequest);
    socket.on('room:kicked', onKicked);

    return () => {
      socket.off('room:state', onState);
      socket.off('participants:update', onParticipants);
      socket.off('room:joinRequest', onJoinRequest);
      socket.off('room:kicked', onKicked);
    };
  }, [code, socket, navigate]);

  // Keep `you` (role/avatar/name) in sync when the host promotes/demotes or you rename/re-pick avatar.
  useEffect(() => {
    if (!room || !you) return;
    const updated = room.participants.find((p) => p.id === you.id);
    if (updated && (updated.role !== you.role || updated.name !== you.name || updated.avatar !== you.avatar)) {
      setYou(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  function respondToJoin(reqId, approve) {
    socket.emit('room:joinApprove', { reqId, approve });
    setJoinRequests((prev) => prev.filter((r) => r.reqId !== reqId));
  }

  function submitRename(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    socket.emit('user:rename', newName.trim());
    sessionStorage.setItem('musicroom:name', newName.trim());
    setRenaming(false);
    setNewName('');
  }

  if (needsGate) {
    return (
      <div className="page home-page">
        <div className="home-card">
          <h1 className="brand">🎧 Join Room {code}</h1>
          {gatePending ? (
            <div className="pending-box">
              <div className="spinner" />
              <p>Waiting for host approval…</p>
            </div>
          ) : (
            <form className="form" onSubmit={(e) => { e.preventDefault(); tryJoin(gatePassword); }}>
              <label>Your name</label>
              <input value={gateName} onChange={(e) => setGateName(e.target.value)} maxLength={24} />
              <label>Password (if required)</label>
              <input type="password" value={gatePassword} onChange={(e) => setGatePassword(e.target.value)} />
              {joinError && <div className="error-text">{joinError}</div>}
              <button className="btn primary" disabled={gateBusy || !gateName.trim()}>{gateBusy ? 'Joining…' : 'Join Room'}</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!room || !you) {
    return (
      <div className="page home-page">
        <div className="spinner" />
      </div>
    );
  }

  const canControl = you.id === room.hostId || you.role === 'codj';
  const hasVoted = false; // per-session vote state is tracked server-side; button re-enables on new track

  return (
    <div className="page room-page">
      <Reactions socket={socket} />
      <JoinApprovalModal requests={joinRequests} onRespond={respondToJoin} />

      <header className="room-header">
        <div>
          <h2>{room.name}</h2>
          <span className="muted">Room {room.code} · {room.participants.length} listening</span>
        </div>
        <div className="header-actions">
          {renaming ? (
            <form onSubmit={submitRename} className="inline-form">
              <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New name" maxLength={24} />
              <button className="btn small">Save</button>
            </form>
          ) : (
            <button className="btn small ghost" onClick={() => { setRenaming(true); setNewName(you.name); }}>✏️ Rename</button>
          )}
          <div className="avatar-picker-wrap">
            <button className="btn small ghost" onClick={() => setPickingAvatar((v) => !v)}>{you.avatar || '🙂'} Avatar</button>
            {pickingAvatar && (
              <div className="avatar-picker">
                {AVATAR_CHOICES.map((a) => (
                  <button key={a} className="emoji-btn" onClick={() => { socket.emit('user:setAvatar', a); setPickingAvatar(false); }}>{a}</button>
                ))}
              </div>
            )}
          </div>
          <ThemeToggle />
          <button className="btn small ghost" onClick={() => { socket.emit('room:leave'); navigate('/'); }}>Leave</button>
        </div>
      </header>

      <nav className="mobile-tabs">
        {['player', 'queue', 'chat', 'people'].map((t) => (
          <button key={t} className={mobileTab === t ? 'tab active' : 'tab'} onClick={() => setMobileTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      <div className="room-grid">
        <section className={`col main-col ${mobileTab === 'player' ? 'show-mobile' : ''}`}>
          <Player
            room={room}
            socket={socket}
            canControl={canControl}
            hasVoted={hasVoted}
            onVoteSkip={() => socket.emit('queue:voteSkip')}
          />
          <InvitePanel room={room} />
        </section>

        <section className={`col queue-col ${mobileTab === 'queue' ? 'show-mobile' : ''}`}>
          <Queue room={room} socket={socket} canControl={canControl} />
        </section>

        <section className={`col side-col ${mobileTab === 'chat' ? 'show-mobile' : ''}`}>
          <Chat socket={socket} you={you} />
        </section>

        <section className={`col people-col ${mobileTab === 'people' ? 'show-mobile' : ''}`}>
          <Participants room={room} you={you} socket={socket} />
        </section>
      </div>
    </div>
  );
}
