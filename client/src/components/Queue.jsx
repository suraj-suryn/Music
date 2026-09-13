import { useState } from 'react';
import SearchAdd from './SearchAdd.jsx';

export default function Queue({ room, socket, canControl }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  function move(index, dir) {
    const to = index + dir;
    if (to < 0 || to >= room.queue.length) return;
    socket.emit('queue:reorder', { fromIndex: index, toIndex: to });
  }

  function handleDrop(index) {
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    socket.emit('queue:reorder', { fromIndex: dragIndex, toIndex: index });
    setDragIndex(null);
    setOverIndex(null);
  }

  function requeue(track) {
    socket.emit('queue:add', { track: { type: track.type, source: track.source, title: track.title, artist: track.artist, thumbnail: track.thumbnail } });
  }

  return (
    <div className="panel queue-panel">
      <h3>Queue</h3>
      <SearchAdd socket={socket} queue={room.queue} />
      <div className="queue-list">
        {room.queue.length === 0 && <p className="muted">Queue is empty — add a song above.</p>}
        {room.queue.map((track, i) => (
          <div
            className={`queue-item ${i === room.currentIndex ? 'current' : ''} ${dragIndex === i ? 'dragging' : ''} ${overIndex === i ? 'drag-over' : ''}`}
            key={track.id}
            draggable={canControl}
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => { e.preventDefault(); if (canControl) setOverIndex(i); }}
            onDragLeave={() => setOverIndex((cur) => (cur === i ? null : cur))}
            onDrop={() => canControl && handleDrop(i)}
            onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
          >
            {canControl && <span className="drag-handle" title="Drag to reorder">⠿</span>}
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

      {room.history && room.history.length > 0 && (
        <details className="history-section">
          <summary>Recently played ({room.history.length})</summary>
          <div className="queue-list">
            {[...room.history].reverse().map((track) => (
              <div className="queue-item history-item" key={`${track.id}-${track.playedAt}`}>
                <div className="qi-thumb">{track.thumbnail ? <img src={track.thumbnail} alt="" /> : '🎵'}</div>
                <div className="qi-meta">
                  <div className="qi-title">{track.title}</div>
                  <div className="qi-artist">{track.artist}</div>
                </div>
                <button className="btn small" onClick={() => requeue(track)}>Re-queue</button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
