# GrooveSync 🎵

A synchronized group music listening app — like FM radio for your friend group.

## Features
- **Synchronized playback** — All members hear the same track at the same timestamp simultaneously
- **YouTube, SoundCloud, MP3 uploads** — Multiple music sources
- **Private rooms** — Invite-only via token link
- **Roles** — Admin (owns room) → DJ (controls playback) → Listener (adds to queue)
- **Web + Mobile** — React web app + Expo mobile app

---

## Prerequisites
- Node.js 18+
- pnpm (`npm install -g pnpm`)
- MongoDB (local or Atlas)
- (Optional) AWS S3 for MP3 uploads

---

## Quick Start

### 1. Install dependencies
```bash
pnpm install
```

### 2. Configure the server
```bash
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI and JWT secrets
```

### 3. Start the server
```bash
cd server
pnpm dev
# Server runs on http://localhost:4000
```

### 4. Start the web app
```bash
cd apps/web
pnpm dev
# Web app runs on http://localhost:5173
```

### 5. Start the mobile app
```bash
cd apps/mobile
pnpm start
# Then scan QR code with Expo Go app
```

---

## Project Structure
```
/
├── apps/
│   ├── web/          ← React + Vite web app
│   └── mobile/       ← Expo React Native app
│       └── src/app/  ← Expo Router file-based routing
├── packages/
│   └── shared/       ← Shared types, hooks, stores, socket, adapters
└── server/           ← Express + Socket.io + MongoDB backend
```

---

## Environment Variables (server/.env)
| Variable | Description |
|---|---|
| `PORT` | Server port (default 4000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for access tokens |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens |
| `CLIENT_URL` | Web app URL for CORS |
| `AWS_BUCKET_NAME` | (Optional) S3 bucket for MP3 uploads |
| `AWS_REGION` | (Optional) AWS region |
| `AWS_ACCESS_KEY_ID` | (Optional) AWS credentials |
| `AWS_SECRET_ACCESS_KEY` | (Optional) AWS credentials |

---

## How Sync Works
1. Server owns all playback state — clients never self-drive
2. NTP-style clock sync (5-round handshake) calibrates client clocks
3. When DJ hits Play/Seek, server broadcasts `PLAYBACK_STATE` with `executeAt = now + 500ms`
4. All clients wait until the scheduled time, then seek + play simultaneously
5. A sync loop every 2s checks drift: soft corrections up to 300ms, hard seek beyond 1.5s

---

## Roles
| Role | Can Do |
|---|---|
| Admin | Everything + invite/kick members, grant/revoke DJ |
| DJ | Play, Pause, Seek, Skip, Load track, Remove from queue |
| Listener | Add tracks to queue |
