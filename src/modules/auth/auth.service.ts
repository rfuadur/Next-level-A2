import bcrypt from 'bcrypt';
import { AppError } from '../../utils/AppError';
import { signToken } from '../../utils/jwt';
import * as authRepository from './auth.repository';
import { LoginInput, LoginResult, PublicUser, SignupInput } from './auth.types';

// Cost factor for bcrypt. 10 keeps hashing around 100 ms, which is slow
// enough to hurt an attacker and fast enough for a login request.
const SALT_ROUNDS = 10;

// A hash of a random throwaway string. When the email does not exist we still
// run a comparison against this, so a missing account and a wrong password take
// the same amount of time and cannot be told apart from the outside.
const DUMMY_HASH = '$2b$10$t5N4wiMAbPWXRUdBqGnOHehNENrmee9OH2397QfGjwxsRtDH5i//.';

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

export const login = async (input: LoginInput): Promise<LoginResult> => {
  const user = await authRepository.findByEmail(input.email);

  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.password ?? DUMMY_HASH
  );

  // One message for both failures, so the response never reveals whether an
  // email is registered.
  if (!user || !passwordMatches) {
    throw AppError.unauthorized('Invalid email or password');
  }

  return {
    token: signToken({ id: user.id, role: user.role }),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};
