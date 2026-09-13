import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      devOptions: { enabled: true, type: 'module' },
      manifest: {
        name: 'SyncTunes — Listen Together',
        short_name: 'SyncTunes',
        description: 'Real-time music rooms — listen together in sync.',
        theme_color: '#0f0c1d',
        background_color: '#0f0c1d',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Don't cache API/socket calls — playback state must always be live.
        navigateFallbackDenylist: [/^\/api\//, /^\/socket\.io\//],
      },
    }),
  ],
  server: {
    port: 5173,
    host: true,
    // Allow LAN IPs and Cloudflare Quick Tunnel hostnames (used for temporary internet access in dev).
    allowedHosts: ['.trycloudflare.com'],
  },
});
