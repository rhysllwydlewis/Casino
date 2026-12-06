import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static build: relative base so the dist folder works from any sub-path or file host.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          pixi: ['pixi.js'],
        },
      },
    },
  },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as never);
