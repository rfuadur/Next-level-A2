import dotenv from 'dotenv';

dotenv.config({ quiet: true });

/**
 * Reads a variable that the application cannot run without.
 * Failing here (at boot) is much easier to debug than failing later
 * on the first request that needs the value.
 */
const required = (key: string): string => {
  const value = process.env[key];

  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value.trim();
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
} as const;
