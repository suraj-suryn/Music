import React, { useState } from 'react';
import { getSocket, useQueueStore, api } from '@groovesync/shared';
import styles from './AddTrackForm.module.css';

// Utilities to parse YouTube video ID from URL
function parseYouTubeId(url: string): string | null {
  const patterns = [
    /(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/,
    /^([A-Za-z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function isSoundCloudUrl(url: string): boolean {
  return url.includes('soundcloud.com/');
}

interface Props {
  canControl: boolean;
  onLoadDirect?: (track: any) => void;
}

export default function AddTrackForm({ canControl, onLoadDirect }: Props) {
  const socket = getSocket();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<'url' | 'upload'>('url');

  const addToQueue = (track: any) => {
    socket.emit('QUEUE_ADD', track);
    setUrl('');
    setTitle('');
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const ytId = parseYouTubeId(url.trim());
    if (ytId) {
      const track = {
        id: ytId,
        source: 'youtube',
        title: title || `YouTube: ${ytId}`,
        url: `https://www.youtube.com/watch?v=${ytId}`,
        thumbnail: `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`,
        durationMs: 0,
      };
      if (canControl && onLoadDirect) onLoadDirect(track);
      else addToQueue(track);
      return;
    }

    if (isSoundCloudUrl(url.trim())) {
      const track = {
        id: url.trim(),
        source: 'soundcloud',
        title: title || url.trim(),
        url: url.trim(),
        durationMs: 0,
      };
      if (canControl && onLoadDirect) onLoadDirect(track);
      else addToQueue(track);
      return;
    }

    alert('Enter a valid YouTube URL (youtube.com or youtu.be) or SoundCloud URL');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Request presigned URL
      const { data } = await api.post('/upload/request', {
        filename: file.name,
        contentType: file.type || 'audio/mpeg',
      });

      // Upload to S3
      await fetch(data.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type || 'audio/mpeg' },
      });

      const track = {
        id: data.key,
        source: 'upload',
        title: title || file.name.replace(/\.[^.]+$/, ''),
        url: data.fileUrl,
        durationMs: 0,
      };
      if (canControl && onLoadDirect) onLoadDirect(track);
      else addToQueue(track);
    } catch (err) {
      alert('Upload failed. S3 may not be configured. See server/.env.example');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.tabs}>
        <button
          className={tab === 'url' ? styles.activeTab : ''}
          onClick={() => setTab('url')}
        >
          YouTube / SoundCloud
        </button>
        <button
          className={tab === 'upload' ? styles.activeTab : ''}
          onClick={() => setTab('upload')}
        >
          Upload MP3
        </button>
      </div>

      {tab === 'url' && (
        <form className={styles.form} onSubmit={handleUrlSubmit}>
          <input
            type="text" placeholder="Paste YouTube or SoundCloud URL"
            value={url} onChange={(e) => setUrl(e.target.value)} required
          />
          <input
            type="text" placeholder="Track title (optional)"
            value={title} onChange={(e) => setTitle(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            {canControl ? '▶ Play Now' : '+ Add to Queue'}
          </button>
        </form>
      )}

      {tab === 'upload' && (
        <div className={styles.form}>
          <input
            type="text" placeholder="Track title (optional)"
            value={title} onChange={(e) => setTitle(e.target.value)}
          />
          <label className={styles.fileLabel}>
            {uploading ? 'Uploading...' : 'Choose MP3 / Audio File'}
            <input
              type="file" accept="audio/*"
              onChange={handleFileUpload}
              disabled={uploading}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
