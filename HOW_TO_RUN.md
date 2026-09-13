# ▶️ How to Run — SyncTunes

Step-by-step instructions to get the app running locally (Windows / PowerShell). For architecture, features, and
production notes, see [README.md](README.md).

## Prerequisites
- Node.js 18+ and npm (check with `node -v` / `npm -v`)
- Two people testing together? Have both devices on the same Wi-Fi, or deploy per the "Internet" section below.

## Option A — One-click launcher (installs deps, starts everything, opens your browser, exposes it to the internet)
Handles first-time `npm install`, creates `.env` files if missing, starts both dev servers, opens a free Cloudflare
Quick Tunnel for each so the app gets a **public HTTPS URL automatically** (no account/deploy needed), wires that
URL into the client/server config, then opens the public URL in a browser — **Microsoft Edge if it's installed,
otherwise your system default** (Edge is a preference, not a requirement).

**Windows:** double-click [run.bat](run.bat), or from PowerShell:
```powershell
.\run.ps1
```

**Linux / macOS:**
```bash
chmod +x run.sh   # first time only
./run.sh
```

The script prints both the local URL and the public URL/QR-shareable link — share the public one with anyone,
anywhere. Each run gets a fresh random tunnel URL (see [CLOUDFLARE_TUNNEL.md](CLOUDFLARE_TUNNEL.md) for details and
caveats of these free quick tunnels). Close the dev-server window (Windows) or press Ctrl+C (Linux/macOS) to stop
everything, including the tunnels.

## Option B — One command from the repo root
```powershell
cd "Music"
npm run install:all   # installs server/ and client/ dependencies
npm run dev            # starts backend (:4000) and frontend (:5173) together
```
Then open **http://localhost:5173** in your browser.

## Option C — Run each app separately (two terminals)

### Terminal 1 — Backend
```powershell
cd "Music\server"
copy .env.example .env      # first time only
npm install                 # first time only
npm run dev
```
Backend runs at `http://localhost:4000`. Check it's alive:
```powershell
Invoke-RestMethod http://localhost:4000/api/health
```

### Terminal 2 — Frontend
```powershell
cd "Music\client"
copy .env.example .env      # first time only
npm install                 # first time only
npm run dev
```
Frontend runs at `http://localhost:5173`. Open that URL in your browser.

## Try it out
1. Open `http://localhost:5173`, enter your name, click **Create Room**.
2. Add a song: **Queue** tab → **Paste Link** tab → paste any YouTube URL → **Add**.
3. Copy the invite link or scan the QR code from the **Invite** panel on another device/tab to join as a guest.
4. As host, use the player controls (▶ ⏸ ⏭ ⏮ 🔀 🔁) — every connected client stays in sync automatically.
5. Try chat, emoji reactions, vote-to-skip (as a guest), and the **People** tab to promote a co-DJ or kick someone.

## Enable YouTube search (optional)
Without an API key, users can still paste YouTube links directly — search just won't return results.
1. Get a free key: https://console.cloud.google.com/apis/library/youtube.googleapis.com
2. Add it to `server/.env`: `YOUTUBE_API_KEY=your_key_here`
3. Restart the backend (`npm run dev` in `server/`, or restart `npm run dev` at the root).

## Test on your phone (same Wi-Fi)
1. With the frontend running, note the **Network** URL Vite prints, e.g. `http://192.168.1.41:5173`.
2. Open that URL on your phone's browser (same Wi-Fi network as your PC).
3. If the phone can't reach the socket server, set `VITE_SERVER_URL` in `client/.env` to your PC's LAN IP and port
   4000 (e.g. `http://192.168.1.41:4000`), then restart the frontend.

## Run over the internet
Deploy `server/` (e.g. Render, Fly.io, Railway) and `client/` (e.g. Vercel, Netlify) separately, then:
- Set `CLIENT_ORIGIN` in the deployed server's environment to the deployed client's URL.
- Set `VITE_SERVER_URL` in the deployed client's environment to the deployed server's URL.
- Redeploy both so the new environment variables take effect.

For quick internet-wide testing without deploying anywhere, see [CLOUDFLARE_TUNNEL.md](CLOUDFLARE_TUNNEL.md).

## Troubleshooting
| Problem | Fix |
|---|---|
| "Room not found" when joining | Room codes reset if the server restarts (state is in-memory) — create a new room. |
| Blank/black YouTube player | Some videos block embedding; try a different video or a direct MP3/WAV link/upload. |
| Audio doesn't auto-play | Browsers block autoplay until you interact with the page — click the "🔊 Tap to enable audio" button that appears. |
| CORS error in browser console | Make sure `CLIENT_ORIGIN` (server) and `VITE_SERVER_URL` (client) match how you're actually accessing each app. |
| Upload fails | Only `.mp3` / `.wav` under 30MB are accepted. |
