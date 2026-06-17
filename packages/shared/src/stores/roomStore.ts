import { create } from 'zustand';
import { Room, Member } from '../types';
import { api } from './authStore';

interface RoomStore {
  rooms: Room[];
  currentRoom: Room | null;
  onlineMembers: Set<string>;
  loading: boolean;
  error: string | null;
  fetchRooms: () => Promise<void>;
  fetchRoom: (id: string) => Promise<void>;
  createRoom: (name: string) => Promise<Room | null>;
  joinByToken: (token: string) => Promise<Room | null>;
  setCurrentRoom: (room: Room | null) => void;
  updateMembers: (members: Member[]) => void;
  setMemberOnline: (userId: string, online: boolean) => void;
}

export const useRoomStore = create<RoomStore>((set, get) => ({
  rooms: [],
  currentRoom: null,
  onlineMembers: new Set(),
  loading: false,
  error: null,

  fetchRooms: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/rooms');
      set({ rooms: data, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || 'Failed to load rooms', loading: false });
    }
  },

  fetchRoom: async (id) => {
    set({ loading: true });
    try {
      const { data } = await api.get(`/rooms/${id}`);
      set({ currentRoom: data, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || 'Room not found', loading: false });
    }
  },

  createRoom: async (name) => {
    try {
      const { data } = await api.post('/rooms', { name });
      set((s) => ({ rooms: [data, ...s.rooms] }));
      return data;
    } catch {
      return null;
    }
  },

  joinByToken: async (token) => {
    try {
      const { data } = await api.post(`/rooms/join/${token}`);
      set((s) => {
        const exists = s.rooms.find((r) => r._id === data._id);
        return { rooms: exists ? s.rooms : [data, ...s.rooms] };
      });
      return data;
    } catch {
      return null;
    }
  },

  setCurrentRoom: (room) => set({ currentRoom: room }),

  updateMembers: (members) =>
    set((s) => ({
      currentRoom: s.currentRoom ? { ...s.currentRoom, members } : null,
    })),

  setMemberOnline: (userId, online) =>
    set((s) => {
      const next = new Set(s.onlineMembers);
      online ? next.add(userId) : next.delete(userId);
      return { onlineMembers: next };
    }),
}));
