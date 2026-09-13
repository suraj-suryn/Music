import { useEffect, useRef, useState } from 'react';

export default function Chat({ socket, you }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [warning, setWarning] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    function onMessage(msg) {
      setMessages((prev) => [...prev, msg]);
    }
    socket.on('chat:message', onMessage);
    function onState(state) {
      setMessages(state.chat || []);
    }
    socket.on('room:state', onState);
    function onRateLimited(payload) {
      if (payload.scope === 'chat') {
        setWarning(payload.message);
        setTimeout(() => setWarning(''), 3000);
      }
    }
    socket.on('rate:limited', onRateLimited);
    return () => {
      socket.off('chat:message', onMessage);
      socket.off('room:state', onState);
      socket.off('rate:limited', onRateLimited);
    };
  }, [socket]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    socket.emit('chat:message', text.trim());
    setText('');
  }

  return (
    <div className="panel chat-panel">
      <h3>Chat</h3>
      <div className="chat-list" ref={listRef}>
        {messages.map((m) => (
          <div key={m.id} className={`chat-msg ${m.userId === you?.id ? 'mine' : ''}`}>
            <span className="chat-avatar">{m.avatar || '🙂'}</span>
            <span className="chat-name">{m.name}</span>
            <span className="chat-text">{m.text}</span>
          </div>
        ))}
      </div>
      {warning && <div className="error-text">{warning}</div>}
      <form onSubmit={send} className="chat-input-row">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something…" maxLength={500} />
        <button className="btn small">Send</button>
      </form>
    </div>
  );
}
