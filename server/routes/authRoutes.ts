import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppConfig } from '../config/env';
import { authController } from '../controllers/authController';
import { authenticate } from '../middleware/authenticate';
import { loginRules, registrationRules, validate } from '../middleware/validate';

export function authRoutes(config: AppConfig) {
  const router = Router();
  const controller = authController(config);
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many authentication attempts. Try again later.' },
  });
  router.post('/register', limiter, registrationRules, validate, controller.register);
  router.post('/login', limiter, loginRules, validate, controller.login);
  router.get('/me', authenticate(config), controller.me);
  return router;
}
