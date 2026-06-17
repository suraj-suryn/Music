import mongoose, { Document, Schema } from 'mongoose';

export type Role = 'admin' | 'dj' | 'listener';

export interface IMember {
  userId: mongoose.Types.ObjectId;
  username: string;
  role: Role;
}

export interface IRoom extends Document {
  name: string;
  createdBy: mongoose.Types.ObjectId;
  members: IMember[];
  inviteToken: string;
  inviteExpiry: Date | null;
  createdAt: Date;
}

const memberSchema = new Schema<IMember>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    role: { type: String, enum: ['admin', 'dj', 'listener'], default: 'listener' },
  },
  { _id: false }
);

const roomSchema = new Schema<IRoom>(
  {
    name: { type: String, required: true, trim: true, maxlength: 64 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: { type: [memberSchema], default: [] },
    inviteToken: { type: String, required: true, unique: true },
    inviteExpiry: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Room = mongoose.model<IRoom>('Room', roomSchema);
