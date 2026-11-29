import { pool } from '../../config/db';
import { CreateUserData, PublicUser, UserRow } from './auth.types';

/**
 * The only layer that talks SQL. Every value is passed as a positional
 * parameter, so user input can never change the shape of a query.
 */

export const findByEmail = async (email: string): Promise<UserRow | null> => {
  const result = await pool.query<UserRow>(
    `SELECT id, name, email, password, role, created_at, updated_at
       FROM users
      WHERE email = $1`,
    [email]
  );

  return result.rows[0] ?? null;
};

export const create = async (data: CreateUserData): Promise<PublicUser> => {
  // The password column is deliberately left out of RETURNING, so the hash
  // never travels any further than this function.
  const result = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role)
          VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
    [data.name, data.email, data.password, data.role]
  );

  return result.rows[0];
};
