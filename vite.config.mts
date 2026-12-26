import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Web önizlemesi: aynı React Native kodu react-native-web ile tarayıcıda çalışır.
 * Yerel modüllere dokunan dosyaların `.web.ts` karşılıkları vardır; uzantı
 * sırası sayesinde tarayıcı paketine yalnızca onlar girer.
 */
const extensions = [
  '.web.tsx',
  '.web.ts',
  '.web.jsx',
  '.web.js',
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.mjs',
  '.json',
];

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  publicDir: 'web-public',
  define: {
    __DEV__: JSON.stringify(mode !== 'production'),
    global: 'globalThis',
  },
  resolve: {
    alias: [{ find: /^react-native$/, replacement: 'react-native-web' }],
    extensions,
  },
  optimizeDeps: {
    rolldownOptions: { resolve: { extensions } },
  },
  server: { port: 5173, strictPort: false },
  build: { outDir: 'dist-web', chunkSizeWarningLimit: 1200 },
}));
