const express = require('express');
const fetch = require('node-fetch');

module.exports = function youtubeRouter() {
  const router = express.Router();

  router.get('/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: 'Missing query' });

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      return res.status(501).json({
        error: 'YouTube search is not configured. Set YOUTUBE_API_KEY in server/.env, or paste a YouTube link directly instead.',
      });
    }

    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/search');
      url.searchParams.set('part', 'snippet');
      url.searchParams.set('type', 'video');
      url.searchParams.set('videoCategoryId', '10'); // Music
      url.searchParams.set('maxResults', '12');
      url.searchParams.set('q', q);
      url.searchParams.set('key', apiKey);

      const r = await fetch(url.toString());
      const data = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: data?.error?.message || 'YouTube search failed' });

      const results = (data.items || []).map((item) => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        artist: item.snippet.channelTitle,
        thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
      }));
      res.json({ results });
    } catch (err) {
      res.status(500).json({ error: 'YouTube search request failed' });
    }
  });

  // Resolve title/thumbnail for a pasted YouTube link without needing an API key (uses oEmbed).
  router.get('/oembed', async (req, res) => {
    const videoUrl = String(req.query.url || '');
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`;
      const r = await fetch(oembedUrl);
      if (!r.ok) return res.status(404).json({ error: 'Could not resolve video info' });
      const data = await r.json();
      res.json({ title: data.title, artist: data.author_name, thumbnail: data.thumbnail_url });
    } catch (err) {
      res.status(500).json({ error: 'oEmbed lookup failed' });
    }
  });

  return router;
};
