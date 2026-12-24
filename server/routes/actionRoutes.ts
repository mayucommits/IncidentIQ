import { Router } from 'express';
import { query } from 'express-validator';
import { list } from '../controllers/actionController';
import { validate } from '../middleware/validate';

export const actionRoutes = Router();
actionRoutes.get(
  '/',
  query('view').optional().isIn(['all', 'open', 'completed']),
  query('page').optional().isInt({ min: 1, max: 100000 }).toInt(),
  validate,
  list,
);
