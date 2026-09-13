export default function Participants({ room, you, socket }) {
  const isHost = you?.id === room.hostId;

  return (
    <div className="panel participants-panel">
      <h3>Listeners ({room.participants.length})</h3>
      <div className="participant-list">
        {room.participants.map((p) => (
          <div className="participant-row" key={p.id}>
            <span className={`role-dot ${p.role}`} />
            <span className="p-avatar">{p.avatar || '🙂'}</span>
            <span className="p-name">{p.name}{p.id === you?.id ? ' (you)' : ''}</span>
            <span className="p-role">{p.role === 'host' ? 'Host' : p.role === 'codj' ? 'Co-DJ' : ''}</span>
            {isHost && p.id !== you.id && (
              <div className="p-actions">
                <button
                  className="icon-btn tiny"
                  title={p.role === 'codj' ? 'Revoke co-DJ' : 'Make co-DJ'}
                  onClick={() => socket.emit('host:setCoDJ', { targetId: p.id, enabled: p.role !== 'codj' })}
                >
                  🎚
                </button>
                <button className="icon-btn tiny" title="Make host" onClick={() => socket.emit('host:transfer', p.id)}>👑</button>
                <button className="icon-btn tiny danger" title="Kick" onClick={() => socket.emit('host:kick', p.id)}>⛔</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
