import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const projectRoot = process.cwd();

/**
 * The app images live under src/assets and are referenced with root-relative
 * URLs, so they must be copied into the build output too.
 */
function copySourceAssets() {
  return {
    name: 'copy-source-assets',
    apply: 'build' as const,
    closeBundle(error?: Error): void {
      if (error) return;

      const distDir = path.resolve(projectRoot, 'dist');
      const sourceDir = path.resolve(projectRoot, 'src/assets');
      if (!fs.existsSync(distDir) || !fs.existsSync(sourceDir)) return;

      fs.cpSync(sourceDir, path.resolve(distDir, 'src/assets'), {
        recursive: true,
        force: true,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), copySourceAssets()],
  resolve: {
    alias: {
      '@': projectRoot,
    },
  },
});
