// Main barrel export for @groovesync/shared

// Types
export * from './types';

// Utils
export { getSocket, connectSocket, disconnectSocket } from './utils/socketClient';
export { calibrateClock, startClockSync, stopClockSync, serverNow } from './utils/clockSync';

// Adapters
export type { PlayerAdapter } from './adapters/PlayerAdapter';
export { YouTubeAdapter } from './adapters/YouTubeAdapter';
export { SoundCloudAdapter } from './adapters/SoundCloudAdapter';
export { MP3Adapter } from './adapters/MP3Adapter';

// Stores
export { useAuthStore, api } from './stores/authStore';
export { useRoomStore } from './stores/roomStore';
export { useQueueStore } from './stores/queueStore';
export { usePlaybackStore } from './stores/playbackStore';

// Hooks
export { useRoom } from './hooks/useRoom';
export { usePlaybackSync } from './hooks/usePlaybackSync';
export { useQueue } from './hooks/useQueue';
