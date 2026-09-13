const { customAlphabet } = require('nanoid');
const bcrypt = require('bcryptjs');

const genCode = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
const genId = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 12);

/** @typedef {{id:string,title:string,artist?:string,thumbnail?:string,type:'youtube'|'url'|'upload',source:string,duration?:number,addedBy:string,addedByName:string}} Track */

class Room {
  constructor({ name, hostSocketId, hostName, password, requireApproval }) {
    this.code = genCode();
    this.name = name || `${hostName}'s Room`;
    this.hostId = hostSocketId;
    this.passwordHash = password ? bcrypt.hashSync(password, 8) : null;
    this.requireApproval = !!requireApproval;
    this.createdAt = Date.now();

    /** @type {Map<string, {id:string,name:string,role:'host'|'codj'|'guest',joinedAt:number}>} */
    this.participants = new Map();
    this.participants.set(hostSocketId, { id: hostSocketId, name: hostName, role: 'host', joinedAt: Date.now() });

    /** @type {Track[]} */
    this.queue = [];
    this.currentIndex = -1;
    this.history = [];

    this.playback = { isPlaying: false, position: 0, updatedAt: Date.now(), rate: 1 };
    this.shuffle = false;
    this.repeatMode = 'off'; // off | one | all

    this.chat = []; // {id,userId,name,text,ts}
    this.skipVotes = new Set();

    /** @type {Map<string,{id:string,name:string,socketId:string}>} */
    this.pending = new Map();
  }

  checkPassword(password) {
    if (!this.passwordHash) return true;
    return !!password && bcrypt.compareSync(password, this.passwordHash);
  }

  isHost(socketId) {
    return this.hostId === socketId;
  }

  isCoDJ(socketId) {
    const p = this.participants.get(socketId);
    return !!p && p.role === 'codj';
  }

  canControl(socketId) {
    return this.isHost(socketId) || this.isCoDJ(socketId);
  }

  currentTrack() {
    return this.queue[this.currentIndex] || null;
  }

  publicState() {
    return {
      code: this.code,
      name: this.name,
      hostId: this.hostId,
      hasPassword: !!this.passwordHash,
      requireApproval: this.requireApproval,
      participants: [...this.participants.values()],
      queue: this.queue,
      currentIndex: this.currentIndex,
      playback: this.playback,
      shuffle: this.shuffle,
      repeatMode: this.repeatMode,
      skipVotes: this.skipVotes.size,
      neededSkipVotes: this.neededSkipVotes(),
      chat: this.chat.slice(-100),
    };
  }

  neededSkipVotes() {
    const guestCount = [...this.participants.values()].filter((p) => p.role !== 'host').length || 1;
    return Math.max(1, Math.ceil(guestCount / 2));
  }
}

class RoomManager {
  constructor() {
    /** @type {Map<string, Room>} */
    this.rooms = new Map();
    /** @type {Map<string, string>} socketId -> roomCode */
    this.socketRoom = new Map();
  }

  createRoom(opts) {
    const room = new Room(opts);
    this.rooms.set(room.code, room);
    this.socketRoom.set(opts.hostSocketId, room.code);
    return room;
  }

  getRoom(code) {
    return this.rooms.get((code || '').toUpperCase());
  }

  getRoomBySocket(socketId) {
    const code = this.socketRoom.get(socketId);
    return code ? this.rooms.get(code) : null;
  }

  addParticipant(room, socketId, name, role = 'guest') {
    room.participants.set(socketId, { id: socketId, name, role, joinedAt: Date.now() });
    this.socketRoom.set(socketId, room.code);
  }

  removeParticipant(socketId) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return null;
    room.participants.delete(socketId);
    room.skipVotes.delete(socketId);
    this.socketRoom.delete(socketId);

    // reassign host if the host left
    if (room.hostId === socketId) {
      const next = [...room.participants.values()][0];
      if (next) {
        room.hostId = next.id;
        next.role = 'host';
      }
    }

    if (room.participants.size === 0) {
      this.rooms.delete(room.code);
      return null;
    }
    return room;
  }

  newId() {
    return genId();
  }
}

module.exports = { RoomManager, Room };
