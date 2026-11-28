/** The only two roles the system recognises. */
export type UserRole = 'attendee' | 'organizer';

/** Exactly what the JWT carries, and what the auth middleware puts on the request. */
export interface AuthenticatedUser {
  id: number;
  role: UserRole;
}
