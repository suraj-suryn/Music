import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const serverUrl = (typeof window !== 'undefined' && (window as any).__GROOVESYNC_SERVER_URL__)
      || process.env.VITE_SERVER_URL
      || process.env.EXPO_PUBLIC_SERVER_URL
      || 'http://localhost:4000';

    socket = io(serverUrl, {
      autoConnect: false,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function connectSocket(token: string) {
  const s = getSocket();
  s.auth = { token };
  s.connect();
  return s;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
