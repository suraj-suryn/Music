import { getSocket } from './socketClient';

interface ClockSync {
  offset: number; // clientTime + offset ≈ serverTime
}

let clockSync: ClockSync = { offset: 0 };
let syncInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Run 5 NTP-style round trips, discard outlier, average the rest.
 * Call once after socket connects, then recalibrate every 30s.
 */
export async function calibrateClock(): Promise<number> {
  const socket = getSocket();
  const ROUNDS = 5;
  const offsets: number[] = [];

  for (let i = 0; i < ROUNDS; i++) {
    const offset = await singlePing(socket, i);
    offsets.push(offset);
    await sleep(100);
  }

  // Discard min and max, average the rest
  offsets.sort((a, b) => a - b);
  const trimmed = offsets.slice(1, offsets.length - 1);
  clockSync.offset = trimmed.reduce((s, v) => s + v, 0) / trimmed.length;
  return clockSync.offset;
}

function singlePing(socket: ReturnType<typeof getSocket>, seq: number): Promise<number> {
  return new Promise((resolve) => {
    const t1 = Date.now();
    socket.emit('CLOCK_PING', { t1, seq });
    const handler = (data: { t1: number; t2: number; t3: number; seq: number }) => {
      if (data.seq !== seq) return;
      const t4 = Date.now();
      const offset = ((data.t2 - data.t1) + (data.t3 - t4)) / 2;
      socket.off('CLOCK_PONG', handler);
      resolve(offset);
    };
    socket.on('CLOCK_PONG', handler);
  });
}

export function startClockSync() {
  calibrateClock();
  syncInterval = setInterval(calibrateClock, 30_000);
}

export function stopClockSync() {
  if (syncInterval) { clearInterval(syncInterval); syncInterval = null; }
}

/** Convert local client time to estimated server time */
export function clientToServer(clientMs: number): number {
  return clientMs + clockSync.offset;
}

/** Get current estimated server time */
export function serverNow(): number {
  return Date.now() + clockSync.offset;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
