import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // VITE_BASE=./ builds a portable copy that runs from any folder (used with VITE_HASH_ROUTER=true for demo hosting)
    base: env.VITE_BASE || '/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, 'src') },
    },
    build: {
      rolldownOptions: {
        output: {
          // Long-lived vendor chunk: library code stays cached across site deploys (Rolldown codeSplitting groups).
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 20 },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      // When connected to Laravel: requests to /api go to the backend during development
      proxy: env.VITE_API_PROXY
        ? { '/api': { target: env.VITE_API_PROXY, changeOrigin: true } }
        : undefined,
    },
  };
});
