import { defineConfig } from 'vitest/config';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [devvit()],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
