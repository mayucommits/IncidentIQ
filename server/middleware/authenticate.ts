import { RequestHandler } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { AppConfig } from '../config/env';
import { User } from '../models/User';
import { publicUser, TOKEN_AUDIENCE, TOKEN_ISSUER } from '../services/authService';
import { AppError } from '../utils/AppError';

export function authenticate(config: AppConfig): RequestHandler {
  return async (req, res, next) => {
    const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '');
    if (!match) throw new AppError(401, 'Bearer token is required');
    let payload: JwtPayload;
    try {
      const verified = jwt.verify(match[1], config.jwtSecret, {
        algorithms: ['HS256'],
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      });
      if (
        typeof verified === 'string' ||
        typeof verified.exp !== 'number' ||
        typeof verified.sub !== 'string' ||
        !/^[a-f\d]{24}$/i.test(verified.sub)
      )
        throw new Error('Invalid claims');
      payload = verified;
    } catch (error) {
      throw new AppError(
        401,
        error instanceof jwt.TokenExpiredError ? 'Token has expired' : 'Invalid token',
      );
    }
    const user = await User.findById(payload.sub);
    if (!user) throw new AppError(401, 'Invalid token');
    res.locals.user = publicUser(user);
    next();
  };
}
