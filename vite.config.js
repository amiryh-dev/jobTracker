import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In development, send /api calls to the Express server
    proxy: { '/api': 'http://localhost:5001' },
  },
  // Unit tests (Vitest). Cypress E2E tests live in /cypress and run separately.
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}', 'server/**/*.test.js'],
    environmentMatchGlobs: [['server/**', 'node']],
    css: false,
  },
});
