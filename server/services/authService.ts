import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { AppConfig } from '../config/env';
import { User, UserFields } from '../models/User';
import { AppError } from '../utils/AppError';
import { validPassword } from '../utils/password';

export const TOKEN_ISSUER = 'incidentiq-api';
export const TOKEN_AUDIENCE = 'incidentiq-client';
const BCRYPT_ROUNDS = 12;
const dummyHash = bcrypt.hashSync('unused-account-password', BCRYPT_ROUNDS);

export function publicUser(user: UserFields & { _id: Types.ObjectId }) {
  return { id: user._id.toString(), name: user.name, email: user.email, createdAt: user.createdAt };
}

function authResponse(user: UserFields & { _id: Types.ObjectId }, config: AppConfig) {
  const accessToken = jwt.sign({}, config.jwtSecret, {
    algorithm: 'HS256',
    subject: user._id.toString(),
    expiresIn: config.jwtExpiresInSeconds,
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });
  return {
    user: publicUser(user),
    accessToken,
    tokenType: 'Bearer',
    expiresIn: config.jwtExpiresInSeconds,
  };
}

export async function register(
  input: { name: string; email: string; password: string },
  config: AppConfig,
) {
  if (!validPassword(input.password))
    throw new AppError(
      422,
      'Password must contain at least 12 characters and at most 72 UTF-8 bytes',
    );
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  // MongoDB's unique index also protects concurrent registrations.
  const user = await User.create({
    name: input.name,
    email: input.email.trim().toLowerCase(),
    passwordHash,
  });
  return authResponse(user, config);
}

export async function login(email: string, password: string, config: AppConfig) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash || dummyHash);
  if (!user || !matches) throw new AppError(401, 'Invalid email or password');
  return authResponse(user, config);
}
