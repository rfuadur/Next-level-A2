import bcrypt from 'bcrypt';
import { AppError } from '../../utils/AppError';
import * as authRepository from './auth.repository';
import { PublicUser, SignupInput } from './auth.types';

// Cost factor for bcrypt. 10 keeps hashing around 100 ms, which is slow
// enough to hurt an attacker and fast enough for a login request.
const SALT_ROUNDS = 10;

export const signup = async (input: SignupInput): Promise<PublicUser> => {
  const existingUser = await authRepository.findByEmail(input.email);

  if (existingUser) {
    throw AppError.conflict('This email address is already registered');
  }

  const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);

  return authRepository.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    role: input.role ?? 'attendee',
  });
};
