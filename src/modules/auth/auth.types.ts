import { UserRole } from '../../types';

/** A row of the users table exactly as Postgres returns it. */
export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

/** A user as the API exposes it: the same row minus the password hash. */
export type PublicUser = Omit<UserRow, 'password'>;

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

/** What the repository needs to insert, with the hash already computed. */
export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}
