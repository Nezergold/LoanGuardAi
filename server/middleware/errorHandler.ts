import type { ErrorRequestHandler, RequestHandler } from 'express';
import { env } from '../config/env';
import { HttpError } from '../lib/errors';

export const apiNotFoundHandler: RequestHandler = (req, res) => {
  res
    .status(404)
    .json({ error: `No API route for ${req.method} ${req.originalUrl}.` });
};

interface BodyParserError extends Error {
  status?: number;
  type?: string;
}

/** One place for all API errors. The client shows the message it gets. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const parserError = err as BodyParserError;
  const isHttpError = err instanceof HttpError;

  const parserStatus =
    typeof parserError?.status === 'number' ? parserError.status : 0;
  const isClientError = parserStatus >= 400 && parserStatus < 500;

  const status = isHttpError ? err.status : isClientError ? parserStatus : 500;

  let message: string;
  if (parserError?.type === 'entity.parse.failed') {
    message = 'Request body must be valid JSON.';
  } else if (parserError?.type === 'entity.too.large') {
    message = 'Request body is too large.';
  } else if (status === 500 && env.isProduction) {
    message = 'Unexpected server error.';
  } else if (err instanceof Error && err.message) {
    message = err.message;
  } else {
    message = 'Unexpected server error.';
  }

  console.error(`[error] ${req.method} ${req.originalUrl}: ${message}`);

  if (res.headersSent) return;
  res.status(status).json({ error: message });
};
