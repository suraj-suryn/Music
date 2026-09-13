require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const uploadRouter = require('./src/routes/upload');
const youtubeRouter = require('./src/routes/youtube');
const { attachSocketHandlers, manager } = require('./src/socketHandlers');

const PORT = process.env.PORT || 4000;

// CLIENT_ORIGIN may be a comma-separated list (e.g. for prod + staging). Beyond that explicit
// allowlist, we also allow private LAN origins so phones/laptops on the same Wi-Fi just work.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim());
const PRIVATE_LAN_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(:\d+)?$/;

function corsOriginCheck(origin, callback) {
  if (!origin) return callback(null, true); // same-origin / non-browser requests
  if (allowedOrigins.includes(origin) || PRIVATE_LAN_ORIGIN.test(origin)) return callback(null, true);
  callback(new Error('Not allowed by CORS'));
}

const app = express();
app.use(cors({ origin: corsOriginCheck, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/rooms/:code/exists', (req, res) => {
  const room = manager.getRoom(req.params.code);
  res.json({ exists: !!room, requireApproval: room?.requireApproval, hasPassword: room?.hasPassword ?? room?.passwordHash != null });
});

app.use('/api/upload', uploadRouter());
app.use('/api/youtube', youtubeRouter());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: corsOriginCheck, credentials: true },
  maxHttpBufferSize: 1e6,
});

attachSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`Music room server listening on http://localhost:${PORT}`);
});
