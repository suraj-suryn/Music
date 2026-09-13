import SearchAdd from './SearchAdd.jsx';

export default function Queue({ room, socket, canControl }) {
  function move(index, dir) {
    const to = index + dir;
    if (to < 0 || to >= room.queue.length) return;
    socket.emit('queue:reorder', { fromIndex: index, toIndex: to });
  }

  return (
    <div className="panel queue-panel">
      <h3>Queue</h3>
      <SearchAdd socket={socket} />
      <div className="queue-list">
        {room.queue.length === 0 && <p className="muted">Queue is empty — add a song above.</p>}
        {room.queue.map((track, i) => (
          <div className={`queue-item ${i === room.currentIndex ? 'current' : ''}`} key={track.id}>
            <div className="qi-thumb">{track.thumbnail ? <img src={track.thumbnail} alt="" /> : '🎵'}</div>
            <div className="qi-meta">
              <div className="qi-title">{track.title}</div>
              <div className="qi-artist">{track.artist} · {track.addedByName}</div>
            </div>
            {canControl && (
              <div className="qi-actions">
                <button className="icon-btn tiny" onClick={() => move(i, -1)} title="Move up">↑</button>
                <button className="icon-btn tiny" onClick={() => move(i, 1)} title="Move down">↓</button>
                <button className="icon-btn tiny" onClick={() => socket.emit('queue:jump', i)} title="Play now">▶</button>
                <button className="icon-btn tiny danger" onClick={() => socket.emit('queue:remove', track.id)} title="Remove">✕</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
