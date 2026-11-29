/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite builds and serves the app. The "test" part configures Vitest (our test runner).
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom', // a pretend browser, so tests can use localStorage and render components
    setupFiles: './src/test-setup.ts',
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
