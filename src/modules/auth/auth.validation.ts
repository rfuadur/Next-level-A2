import { z } from 'zod';

export const signupSchema = z.object({
  name: z
    .string('Name is required')
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  email: z
    .string('Email is required')
    .trim()
    .toLowerCase()
    .pipe(z.email('A valid email address is required')),
  password: z
    .string('Password is required')
    .min(6, 'Password must be at least 6 characters')
    // bcrypt only looks at the first 72 bytes, so anything longer is misleading.
    .max(72, 'Password must be at most 72 characters'),
  role: z
    .enum(['attendee', 'organizer'], 'Role must be either attendee or organizer')
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string('Email is required')
    .trim()
    .toLowerCase()
    .pipe(z.email('A valid email address is required')),
  // No length rule here: a wrong password is a 401, not a validation error.
  password: z.string('Password is required').min(1, 'Password is required'),
});
