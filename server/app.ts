import express, { type Express } from 'express';
import { errorHandler } from './middleware/errorHandler';
import { apiRouter } from './routes';
import { mountFrontend } from './views/frontend';

/** Builds the Express app: JSON body parsing, API routes, frontend, errors. */
export async function createApp(): Promise<Express> {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Every API route lives under /api and is defined in server/routes.
  app.use('/api', apiRouter);

  await mountFrontend(app);

  app.use(errorHandler);

  return app;
}
