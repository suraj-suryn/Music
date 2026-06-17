import mongoose, { Document, Schema } from 'mongoose';
import { TrackSource } from './Queue';

export interface IPlayback extends Document {
  roomId: mongoose.Types.ObjectId;
  trackId: string | null;
  source: TrackSource | null;
  trackUrl: string | null;
  trackTitle: string | null;
  positionAtStartMs: number;
  startedAtServerTime: number; // epoch ms
  isPlaying: boolean;
  updatedAt: Date;
}

const playbackSchema = new Schema<IPlayback>(
  {
    roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true, unique: true },
    trackId: { type: String, default: null },
    source: { type: String, enum: ['youtube', 'soundcloud', 'upload'], default: null },
    trackUrl: { type: String, default: null },
    trackTitle: { type: String, default: null },
    positionAtStartMs: { type: Number, default: 0 },
    startedAtServerTime: { type: Number, default: 0 },
    isPlaying: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Playback = mongoose.model<IPlayback>('Playback', playbackSchema);
