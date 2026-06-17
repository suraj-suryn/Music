import mongoose, { Document, Schema } from 'mongoose';

export type TrackSource = 'youtube' | 'soundcloud' | 'upload';

export interface ITrack {
  id: string;
  source: TrackSource;
  title: string;
  thumbnail?: string;
  durationMs: number;
  url: string;
  addedBy: string; // username
  addedAt: Date;
}

export interface IQueue extends Document {
  roomId: mongoose.Types.ObjectId;
  tracks: ITrack[];
}

const trackSchema = new Schema<ITrack>(
  {
    id: { type: String, required: true },
    source: { type: String, enum: ['youtube', 'soundcloud', 'upload'], required: true },
    title: { type: String, required: true },
    thumbnail: { type: String },
    durationMs: { type: Number, default: 0 },
    url: { type: String, required: true },
    addedBy: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const queueSchema = new Schema<IQueue>({
  roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true, unique: true },
  tracks: { type: [trackSchema], default: [] },
});

export const Queue = mongoose.model<IQueue>('Queue', queueSchema);
