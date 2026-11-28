import { AuthenticatedUser } from './index';

/**
 * Express's Request type has no `user` property, so it is added here once.
 * Declaration merging keeps `req.user` type-safe everywhere under strict mode
 * instead of needing a cast in every protected controller.
 */
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
