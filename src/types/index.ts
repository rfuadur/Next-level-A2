/** The only two roles the system recognises. */
export type UserRole = 'attendee' | 'organizer';

/** Exactly what the JWT carries, and what the auth middleware puts on the request. */
export interface AuthenticatedUser {
  id: number;
  role: UserRole;
}

/**
 * Express's Request type has no `user` property, so it is added here once.
 * Declaration merging keeps `req.user` type-safe everywhere under strict mode
 * instead of needing a cast in every protected controller.
 *
 * This lives in a module the auth middleware already imports, rather than in a
 * stand-alone `.d.ts`. A bundler that type-checks from the entry file and walks
 * only the import graph never loads a declaration file nothing imports, so the
 * augmentation would silently vanish and `req.user` would stop compiling there.
 */
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
