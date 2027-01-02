import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {protectTarget} from 'bla-agents';
import {blaVitePlugin} from 'bla-agents/bundler';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        ...blaVitePlugin({
          intensity: 'balanced',
          exclude: /vendor/i,
          honeySourceMap: true,
          failBuildOnError: true,
        }),
        apply: 'build',
      },
      // Shields copied standalone HTML games in dist/games without altering
      // editable source files under public/games/.
      {
        name: 'bla-shield-static-games',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const gamesDir = path.resolve(__dirname, 'dist/games');
          if (!fs.existsSync(gamesDir)) {
            return;
          }
          for (const entry of fs.readdirSync(gamesDir)) {
            if (!entry.endsWith('.html')) {
              continue;
            }
            const gamePath = path.join(gamesDir, entry);
            if (!fs.statSync(gamePath).isFile()) {
              continue;
            }
            protectTarget({
              inputPath: gamePath,
              inPlace: true,
              intensity: 'balanced',
              runtimeDeception: true,
            });
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/') ||
              id.includes('node_modules/lucide-react/')
            ) {
              return 'vendor';
            }
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
