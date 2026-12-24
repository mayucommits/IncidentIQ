import { RequestHandler } from 'express';
import { body, validationResult } from 'express-validator';
import { AppError } from '../utils/AppError';
import { validPassword } from '../utils/password';

const email = () =>
  body('email')
    .isString()
    .bail()
    .trim()
    .isLength({ max: 254 })
    .isEmail()
    .withMessage('Provide a valid email address')
    .bail()
    .customSanitizer((value: string) => value.toLowerCase());

export const registrationRules = [
  body('name')
    .isString()
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must contain 2–80 characters'),
  email(),
  body('password')
    .custom(validPassword)
    .withMessage('Password must contain at least 12 characters and at most 72 UTF-8 bytes'),
];
export const loginRules = [
  email(),
  body('password')
    .isString()
    .bail()
    .isLength({ min: 1 })
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Provide a password of at most 72 UTF-8 bytes'),
];

export const validate: RequestHandler = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    // Omit validator input values, especially passwords.
    next(
      new AppError(
        422,
        'Validation failed',
        result.array().map((error) => ({
          field: error.type === 'field' ? error.path : 'request',
          message: error.msg,
        })),
      ),
    );
    return;
  }
  next();
};
