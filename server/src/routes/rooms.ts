import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { Room } from '../models/Room';
import { Queue } from '../models/Queue';
import { Playback } from '../models/Playback';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// POST /api/rooms — create room
router.post('/', async (req: AuthRequest, res: Response) => {
  const schema = z.object({ name: z.string().min(1).max(64) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }

  const inviteToken = uuidv4();
  const room = await Room.create({
    name: parsed.data.name,
    createdBy: req.userId,
    inviteToken,
    members: [{ userId: req.userId, username: req.username, role: 'admin' }],
  });
  await Queue.create({ roomId: room._id, tracks: [] });
  await Playback.create({ roomId: room._id });
  res.status(201).json(room);
});

// GET /api/rooms — list my rooms
router.get('/', async (req: AuthRequest, res: Response) => {
  const rooms = await Room.find({ 'members.userId': req.userId });
  res.json(rooms);
});

// GET /api/rooms/:id — get room detail
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const room = await Room.findById(req.params.id);
  if (!room) { res.status(404).json({ error: 'Room not found' }); return; }
  const isMember = room.members.some((m) => String(m.userId) === req.userId);
  if (!isMember) { res.status(403).json({ error: 'Not a member' }); return; }
  res.json(room);
});

// POST /api/rooms/join/:token — join via invite link
router.post('/join/:token', async (req: AuthRequest, res: Response) => {
  const room = await Room.findOne({ inviteToken: req.params.token });
  if (!room) { res.status(404).json({ error: 'Invalid invite link' }); return; }
  if (room.inviteExpiry && room.inviteExpiry < new Date()) {
    res.status(410).json({ error: 'Invite link expired' }); return;
  }
  const already = room.members.some((m) => String(m.userId) === req.userId);
  if (!already) {
    room.members.push({ userId: req.userId as any, username: req.username!, role: 'listener' });
    await room.save();
  }
  res.json(room);
});

// DELETE /api/rooms/:id/members/:userId — kick member (admin only)
router.delete('/:id/members/:targetId', async (req: AuthRequest, res: Response) => {
  const room = await Room.findById(req.params.id);
  if (!room) { res.status(404).json({ error: 'Room not found' }); return; }
  const requester = room.members.find((m) => String(m.userId) === req.userId);
  if (requester?.role !== 'admin') { res.status(403).json({ error: 'Admin only' }); return; }
  if (req.params.targetId === req.userId) { res.status(400).json({ error: 'Cannot kick yourself' }); return; }
  room.members = room.members.filter((m) => String(m.userId) !== req.params.targetId);
  await room.save();
  res.json(room);
});

// GET /api/rooms/:id/invite — regenerate invite link (admin only)
router.post('/:id/invite', async (req: AuthRequest, res: Response) => {
  const room = await Room.findById(req.params.id);
  if (!room) { res.status(404).json({ error: 'Room not found' }); return; }
  const requester = room.members.find((m) => String(m.userId) === req.userId);
  if (requester?.role !== 'admin') { res.status(403).json({ error: 'Admin only' }); return; }
  room.inviteToken = uuidv4();
  await room.save();
  res.json({ inviteToken: room.inviteToken });
});

export default router;
