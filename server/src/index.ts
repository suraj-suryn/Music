import express from 'express';
import http from 'http';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import authRouter from './routes/auth';
import roomsRouter from './routes/rooms';
import uploadRouter from './routes/upload';
import { registerSocketHandlers } from './socket';

dotenv.config();

const app = express();
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/upload', uploadRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Socket.io
registerSocketHandlers(io);

// DB connect
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/groovesync';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB error:', err));

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`GrooveSync server running on http://localhost:${PORT}`);
});

export { io };
