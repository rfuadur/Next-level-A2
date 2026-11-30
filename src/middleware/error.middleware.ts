import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorDetail } from '../utils/AppError';
import { env } from '../config/env';

// PostgreSQL error codes we can translate into a meaningful status code.
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';
const NUMERIC_OUT_OF_RANGE = '22003';

interface DatabaseError extends Error {
  code?: string;
  constraint?: string;
}

const isDatabaseError = (error: unknown): error is DatabaseError =>
  error instanceof Error && typeof (error as DatabaseError).code === 'string';

const isJsonParseError = (error: unknown): boolean =>
  error instanceof SyntaxError && 'body' in error;

/**
 * The single place where an error becomes an HTTP response.
 * Anything unrecognised is reported as a 500 with a generic message so stack
 * traces and raw SQL text never reach the client.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: ErrorDetail[] | undefined;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    errors = error.errors;
  } else if (error instanceof ZodError) {
    statusCode = 400;
    message = 'Validation Error';
    errors = error.issues.map((issue) => ({
      field: issue.path.map(String).join('.') || 'body',
      message: issue.message,
    }));
  } else if (isJsonParseError(error)) {
    statusCode = 400;
    message = 'Invalid JSON in request body';
  } else if (isDatabaseError(error)) {
    switch (error.code) {
      case UNIQUE_VIOLATION:
        statusCode = 409;
        message = 'A record with these details already exists';
        break;
      case FOREIGN_KEY_VIOLATION:
        statusCode = 400;
        message = 'Referenced record does not exist';
        break;
      case CHECK_VIOLATION:
        statusCode = 400;
        message = 'Request violates a data constraint';
        break;
      case NUMERIC_OUT_OF_RANGE:
        statusCode = 400;
        message = 'A numeric value in this request is out of range';
        break;
      default:
        break;
    }
  }

  // Unexpected failures are logged on the server, never shipped to the client.
  if (statusCode === 500) {
    console.error('[error]', error instanceof Error ? error.stack : error);
  } else if (env.nodeEnv === 'development') {
    console.error(`[${statusCode}] ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && errors.length > 0 ? { errors } : {}),
  });
};
