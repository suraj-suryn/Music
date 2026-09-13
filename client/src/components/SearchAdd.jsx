import { useRef, useState } from 'react';
import { searchYouTube, resolveYouTubeLink, extractYouTubeId, uploadAudioFile } from '../api.js';

export default function SearchAdd({ socket }) {
  const [tab, setTab] = useState('search'); // search | link | upload
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  function addTrack(track) {
    socket.emit('queue:add', track);
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setError('');
    setBusy(true);
    try {
      const res = await searchYouTube(query);
      setResults(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddLink(e) {
    e.preventDefault();
    if (!link.trim()) return;
    setError('');
    setBusy(true);
    try {
      const ytId = extractYouTubeId(link);
      if (ytId) {
        let meta = { title: 'YouTube video', artist: '', thumbnail: `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` };
        try {
          meta = { ...meta, ...(await resolveYouTubeLink(link)) };
        } catch {
          /* fall back to defaults if oEmbed fails (e.g. private/unlisted video) */
        }
        addTrack({ type: 'youtube', source: ytId, title: meta.title, artist: meta.artist, thumbnail: meta.thumbnail });
      } else {
        addTrack({ type: 'url', source: link, title: link.split('/').pop() || 'Audio link', artist: 'Direct link' });
      }
      setLink('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    setProgress(0);
    try {
      const { url, title } = await uploadAudioFile(file, setProgress);
      addTrack({ type: 'upload', source: url, title, artist: 'Uploaded file' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="search-add">
      <div className="tabs small">
        <button className={tab === 'search' ? 'tab active' : 'tab'} onClick={() => setTab('search')}>Search YouTube</button>
        <button className={tab === 'link' ? 'tab active' : 'tab'} onClick={() => setTab('link')}>Paste Link</button>
        <button className={tab === 'upload' ? 'tab active' : 'tab'} onClick={() => setTab('upload')}>Upload File</button>
      </div>

      {tab === 'search' && (
        <>
          <form onSubmit={handleSearch} className="inline-form">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search songs on YouTube…" />
            <button className="btn" disabled={busy}>Search</button>
          </form>
          <div className="search-results">
            {results.map((r) => (
              <div className="search-result" key={r.videoId}>
                <img src={r.thumbnail} alt="" />
                <div className="sr-meta">
                  <div className="sr-title">{r.title}</div>
                  <div className="sr-artist">{r.artist}</div>
                </div>
                <button
                  className="btn small"
                  onClick={() => addTrack({ type: 'youtube', source: r.videoId, title: r.title, artist: r.artist, thumbnail: r.thumbnail })}
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'link' && (
        <form onSubmit={handleAddLink} className="inline-form">
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="YouTube or direct audio URL…" />
          <button className="btn" disabled={busy}>Add</button>
        </form>
      )}

      {tab === 'upload' && (
        <div className="upload-box">
          <input ref={fileInputRef} type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" onChange={handleFile} disabled={busy} />
          {busy && <div className="progress"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>}
        </div>
      )}

      {error && <div className="error-text">{error}</div>}
    </div>
  );
}
