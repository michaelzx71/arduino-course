/// <reference types="vitest/config" />
import { defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

const repo = process.env.PAGES_REPO;
const owner = process.env.PAGES_OWNER;
const pagesBase = repo && owner && repo.toLowerCase() !== `${owner.toLowerCase()}.github.io` ? `/${repo}/` : '/';

export default defineConfig({
  base: pagesBase,
  plugins: [react()],
  worker: { format: 'es' },
  // the app always runs on its own port (5173 is often taken by other Vite projects).
  server: { port: 5180, strictPort: true, host: true },
  preview: { port: 5181, strictPort: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
});
