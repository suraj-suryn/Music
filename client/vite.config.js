import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    // Allow LAN IPs and Cloudflare Quick Tunnel hostnames (used for temporary internet access in dev).
    allowedHosts: ['.trycloudflare.com'],
  },
});
