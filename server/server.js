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
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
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
  cors: { origin: CLIENT_ORIGIN, credentials: true },
  maxHttpBufferSize: 1e6,
});

attachSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`Music room server listening on http://localhost:${PORT}`);
});
