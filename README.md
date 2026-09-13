# 🎧 SyncTunes — Real-Time Music Room

Create a room, share a code/QR/link, and listen together in sync — over LAN or the internet.

## Stack
- **Client:** React 18 + Vite, `react-router-dom`, `socket.io-client`, `react-youtube`, `qrcode.react`
- **Server:** Node + Express + `socket.io`, in-memory room state, `multer` uploads, YouTube Data API proxy

## Project structure
```
server/   Express + Socket.io backend (rooms, playback sync, chat, uploads)
client/   React + Vite frontend (player, queue, chat, invite/QR, controls)
```

> **Quick start:** see [HOW_TO_RUN.md](HOW_TO_RUN.md) for copy-paste step-by-step setup, LAN/phone testing, and
> troubleshooting. The short version:
> ```
> npm run install:all
> npm run dev
> ```
> then open http://localhost:5173.

## Setup

### 1. Backend
```
cd server
copy .env.example .env
npm install
npm run dev      # or: npm start
```
Runs on `http://localhost:4000`. Optionally set `YOUTUBE_API_KEY` in `.env` to enable **in-app YouTube search**
(get one free at https://console.cloud.google.com/apis/library/youtube.googleapis.com). Without a key, users can
still **paste any YouTube link directly** (auto-resolved via YouTube's public oEmbed endpoint).

### 2. Frontend
```
cd client
copy .env.example .env
npm install
npm run dev
```
Runs on `http://localhost:5173`. Set `VITE_SERVER_URL` in `.env` if the backend isn't on `localhost:4000`.

### 3. Using it on your phone / other devices on the same Wi-Fi
Vite prints a "Network" URL (e.g. `http://192.168.1.41:5173`) — open that on any device on the same network.
Make sure `CLIENT_ORIGIN` in `server/.env` matches how the client is accessed (or leave permissive during LAN testing).

### 4. Using it over the internet
Deploy `server/` (Render/Fly.io/Railway/EC2/etc.) and `client/` (Vercel/Netlify/static host), then point
`VITE_SERVER_URL` (client) and `CLIENT_ORIGIN` (server) at each other's public URLs. Uploaded files are served from
`server/uploads` — for production use, swap this for S3/Blob storage.

## Features implemented
- Create room → shareable 6-character code, invite link, and QR code
- Join by code, with optional **password protection** and **host join-approval** flow
- Add songs by **YouTube search** (needs API key), **pasted YouTube link**, **direct audio URL**, or **MP3/WAV upload**
- Host/co-DJ controls: play, pause, seek, next, previous, shuffle, repeat (off/all/one), queue reordering & removal
- **Server-timestamp based sync** — every client computes `position + (now - updatedAt)` and self-corrects drift, so
  playback stays aligned even with late joiners or momentary lag
- Guests can: suggest songs (added to shared queue), **vote to skip** (majority of non-host listeners), chat live,
  send floating emoji reactions seen by everyone
- Host can: rename self, **transfer host**, **promote/demote co-DJ**, **kick** users; renaming is available to everyone
- Mobile-first responsive layout with bottom tab bar (Player / Queue / Chat / People) on small screens

## Known limitations / things you may want to add next
- **Room state is in-memory** — restarting the server clears all rooms. For production, back it with Redis so it
  survives restarts and can scale across multiple server instances (Socket.io Redis adapter).
- **Reconnect handling is basic** — a page refresh gets a new socket id, so the user rejoins as a "new" participant
  (loses host/co-DJ role) via the join gate. Adding auth tokens + a `rejoinToken` per participant would make refresh
  seamless.
- **YouTube playback** uses the official IFrame Player API (per YouTube's ToS) — there's no way to get a raw audio
  stream from YouTube without violating their terms, so the video iframe is shown rather than audio-only.
- **File uploads** are stored on local disk with type/size validation (mp3/wav, 30MB cap) — fine for demos, but move
  to object storage (S3/Azure Blob) for real deployments, and consider virus scanning for user uploads.
- Not yet included, but straightforward to add if useful: persistent accounts/login, playlists saved across sessions,
  volume normalization across track types, drag-and-drop queue reordering (currently up/down buttons), room history
  after everyone leaves, HTTPS/WSS termination notes for production, rate limiting on chat/reactions.

## Security notes
- Passwords are hashed with bcrypt server-side; the raw password is never stored.
- Only the host/co-DJs can emit playback/queue-modifying events — enforced **server-side** in `socketHandlers.js`,
  not just hidden in the UI.
- Upload route restricts file extension **and** MIME type, and caps size at 30MB.
- `express`'s transitive `qs` dependency has an open moderate advisory with no non-breaking fix currently available
  (would require Express 5) — low risk here since we don't parse complex nested query strings.
