import type { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncRoute = (req: Request, res: Response) => Promise<unknown>;

/** Passes rejected promises to the Express error handler. */
export function asyncHandler(route: AsyncRoute): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    route(req, res).catch(next);
  };
}
