import { useEffect, useState } from 'react';

const EMOJIS = ['❤️', '🔥', '😂', '👏', '🎉', '😮', '💃', '👍'];

export default function Reactions({ socket }) {
  const [floaters, setFloaters] = useState([]);

  useEffect(() => {
    function onReaction(r) {
      setFloaters((prev) => [...prev, { ...r, left: 10 + Math.random() * 80 }]);
      setTimeout(() => {
        setFloaters((prev) => prev.filter((f) => f.id !== r.id));
      }, 2200);
    }
    socket.on('reaction:show', onReaction);
    return () => socket.off('reaction:show', onReaction);
  }, [socket]);

  return (
    <>
      <div className="reaction-layer">
        {floaters.map((f) => (
          <span key={f.id} className="floating-emoji" style={{ left: `${f.left}%` }}>
            {f.emoji}
          </span>
        ))}
      </div>
      <div className="reaction-bar">
        {EMOJIS.map((e) => (
          <button key={e} className="emoji-btn" onClick={() => socket.emit('reaction:send', e)}>
            {e}
          </button>
        ))}
      </div>
    </>
  );
}
