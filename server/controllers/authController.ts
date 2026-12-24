import { RequestHandler } from 'express';
import { matchedData } from 'express-validator';
import { AppConfig } from '../config/env';
import * as authService from '../services/authService';

export function authController(config: AppConfig): {
  register: RequestHandler;
  login: RequestHandler;
  me: RequestHandler;
} {
  return {
    register: async (req, res) => {
      const input = matchedData<{ name: string; email: string; password: string }>(req);
      res.status(201).json({ success: true, data: await authService.register(input, config) });
    },
    login: async (req, res) => {
      const { email, password } = matchedData<{ email: string; password: string }>(req);
      res.json({ success: true, data: await authService.login(email, password, config) });
    },
    me: (_req, res) => {
      res.json({ success: true, data: { user: res.locals.user } });
    },
  };
}
