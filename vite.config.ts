import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

function qbitVersionFilePlugin() {
  return {
    name: 'qbit-version-file',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');
      mkdirSync(distDir, { recursive: true });
      writeFileSync(resolve(distDir, 'version.txt'), '1.0.0\n', 'utf-8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const qbitTarget = env.VITE_QBIT_URL || 'http://localhost:8080';

  return {
    base: './',
    plugins: [react(), tailwindcss(), qbitVersionFilePlugin()],
    build: {
      outDir: 'dist/public',
      emptyOutDir: true,
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            icons: ['lucide-react'],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: qbitTarget,
          changeOrigin: true,
          cookieDomainRewrite: '',
          headers: {
            Referer: qbitTarget,
            Origin: qbitTarget,
          },
        },
      },
    },
  };
});
