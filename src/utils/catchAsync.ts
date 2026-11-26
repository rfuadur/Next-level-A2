import { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

/**
 * Forwards a rejected promise to the error middleware so controllers do not
 * need a try/catch block each.
 */
export const catchAsync = (handler: AsyncRequestHandler): RequestHandler => {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
};
