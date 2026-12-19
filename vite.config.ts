/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  // eSpeak NG finds its .wasm file next to its own script, so it must not be pre-bundled.
  optimizeDeps: { exclude: ['espeak-ng'] },
  test: { include: ['tests/**/*.test.ts'] },
})
