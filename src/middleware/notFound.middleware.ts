import { RequestHandler } from 'express';

/** Runs when no route matched, so unknown paths answer in the API's own shape. */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};
