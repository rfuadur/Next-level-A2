import jwt, { SignOptions, TokenExpiredError } from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticatedUser } from '../types';
import { AppError } from './AppError';

/** Signs the payload the whole API agrees on: { id, role }. */
export const signToken = (payload: AuthenticatedUser): string => {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };

  return jwt.sign(payload, env.jwtSecret, options);
};

/**
 * Verifies the signature and returns a payload that is known to have the right
 * shape. A token that is expired, tampered with, or signed by someone else all
 * end up as a 401, which is what the spec asks for.
 */
export const verifyToken = (token: string): AuthenticatedUser => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);

    if (typeof decoded === 'string') {
      throw new Error('Token payload is not an object');
    }

    const { id, role } = decoded as Partial<AuthenticatedUser>;

    // A valid signature still does not guarantee the payload we expect, so the
    // claims are checked before anything downstream trusts req.user.
    if (typeof id !== 'number' || (role !== 'attendee' && role !== 'organizer')) {
      throw new Error('Token payload is missing a valid id or role');
    }

    return { id, role };
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      throw AppError.unauthorized('Token has expired, please log in again');
    }

    throw AppError.unauthorized('Invalid authentication token');
  }
};
