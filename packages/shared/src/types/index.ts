// ──── Domain Types ────────────────────────────────────────────

export type Role = 'admin' | 'dj' | 'listener';
export type TrackSource = 'youtube' | 'soundcloud' | 'upload';

export interface User {
  id: string;
  email: string;
  username: string;
}

export interface Member {
  userId: string;
  username: string;
  role: Role;
}

export interface Room {
  _id: string;
  name: string;
  createdBy: string;
  members: Member[];
  inviteToken: string;
  createdAt: string;
}

export interface Track {
  id: string;
  source: TrackSource;
  title: string;
  thumbnail?: string;
  durationMs: number;
  url: string;
  addedBy: string;
  addedAt: string;
}

export interface PlaybackState {
  trackId: string | null;
  source: TrackSource | null;
  trackUrl: string | null;
  trackTitle: string | null;
  positionAtStartMs: number;
  startedAtServerTime: number;
  isPlaying: boolean;
}

// ──── Socket Event Payloads ───────────────────────────────────

export interface PlaybackStateEvent {
  action: 'PLAY' | 'PAUSE' | 'SEEK';
  positionMs: number;
  executeAt?: number;
  isPlaying: boolean;
}

export interface TrackChangeEvent {
  track: Track;
  executeAt: number;
}

export interface QueueUpdateEvent {
  queue: Track[];
}

export interface MemberUpdateEvent {
  members: Member[];
}

export interface RoleChangeEvent {
  userId: string;
  newRole: Role;
}

export interface RoomStateEvent {
  members: Member[];
  queue: Track[];
  playback: PlaybackState | null;
}
