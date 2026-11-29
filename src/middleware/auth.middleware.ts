import { Request, RequestHandler } from 'express';
import { AuthenticatedUser, UserRole } from '../types';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/jwt';

const BEARER_PREFIX = 'bearer ';

/**
 * The spec allows either `Authorization: Bearer <token>` or the bare token,
 * so the scheme is stripped when it is there and the rest is used as-is.
 */
const extractToken = (authorizationHeader: string | undefined): string => {
  if (!authorizationHeader) {
    throw AppError.unauthorized('Authentication token is missing');
  }

  const header = authorizationHeader.trim();
  const token = header.toLowerCase().startsWith(BEARER_PREFIX)
    ? header.slice(BEARER_PREFIX.length).trim()
    : header;

  if (token === '') {
    throw AppError.unauthorized('Authentication token is missing');
  }

  return token;
};

/** Verifies the token and attaches { id, role } to req.user. */
export const authenticate: RequestHandler = (req, _res, next) => {
  try {
    req.user = verifyToken(extractToken(req.headers.authorization));
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Role guard. Runs after `authenticate`, so a request that reaches it is
 * already known to be signed in: the only possible answer here is 403.
 */
export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    try {
      const user = getAuthUser(req);

      if (!allowedRoles.includes(user.role)) {
        throw AppError.forbidden(
          'You do not have permission to perform this action'
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * `req.user` is optional on the Express type because most requests have none.
 * Behind `authenticate` it is always set, and this narrows it to a plain
 * AuthenticatedUser so controllers do not need a non-null assertion.
 */
export const getAuthUser = (req: Request): AuthenticatedUser => {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }

  return req.user;
};
