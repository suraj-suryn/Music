# 🌐 Internet access via Cloudflare Tunnel (no deployment needed)

For quick internet-wide testing without deploying to a cloud host, use `cloudflared` (Cloudflare Tunnel) to expose
your local dev servers with public HTTPS URLs. `tools/cloudflared.exe` is already downloaded for you (gitignored).

> These are **free "quick tunnels"** — no Cloudflare account needed, but URLs are random and temporary
> (they die when you close the tunnel) and there's no uptime guarantee. Fine for demos/testing, not production.

## One-time setup already done in this repo
- `client/vite.config.js` → `server.allowedHosts` includes `.trycloudflare.com` (otherwise Vite's dev server
  rejects requests with an unrecognized `Host` header).
- `server/server.js` → CORS allows a comma-separated `CLIENT_ORIGIN` list plus any private LAN origin.

## Steps to run it yourself

1. **Start both apps** (from repo root):
   ```powershell
   npm run dev
   ```

2. **Tunnel the backend** (new terminal):
   ```powershell
   .\tools\cloudflared.exe tunnel --url http://localhost:4000
   ```
   Copy the printed URL, e.g. `https://xxxx.trycloudflare.com`.

3. **Tunnel the frontend** (another new terminal):
   ```powershell
   .\tools\cloudflared.exe tunnel --url http://localhost:5173
   ```
   Copy this URL too, e.g. `https://yyyy.trycloudflare.com`.

4. **Point the client at the backend tunnel** — edit `client/.env`:
   ```
   VITE_SERVER_URL=https://xxxx.trycloudflare.com
   ```
   Vite auto-restarts when `.env` changes — no manual restart needed.

5. **Allow the frontend tunnel through backend CORS** — edit `server/.env`:
   ```
   CLIENT_ORIGIN=http://localhost:5173,https://yyyy.trycloudflare.com
   ```
   Nodemon does **not** watch `.env`, so restart the backend terminal (Ctrl+C, then `npm run dev` again).

6. Open the **frontend tunnel URL** (`https://yyyy.trycloudflare.com`) — share that link (or its QR code from the
   Invite panel) with anyone, anywhere, and they can join your room over the real internet.

## Notes
- Each time you restart a tunnel you get a **new random URL** — repeat steps 4–5 with the new URLs.
- Keep all 4 terminals running (backend, frontend, backend tunnel, frontend tunnel) while testing.
- For anything long-lived/production, use a named Cloudflare Tunnel (requires a free Cloudflare account + domain)
  or deploy properly per [HOW_TO_RUN.md](HOW_TO_RUN.md#run-over-the-internet).
