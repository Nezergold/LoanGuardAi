import express, { type Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { DIST_DIR, env } from '../config/env';

/**
 * Serves the built app in production, and Vite middleware in development.
 */
export async function mountFrontend(app: Express): Promise<void> {
  const serveBuild = env.isProduction && fs.existsSync(DIST_DIR);

  if (serveBuild) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
    return;
  }

  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}
