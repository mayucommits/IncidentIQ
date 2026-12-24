import { RequestHandler } from 'express';
import { matchedData } from 'express-validator';
import { listActions } from '../services/actionService';

export const list: RequestHandler = async (req, res) => {
  res.json({ success: true, data: await listActions(res.locals.user.id, matchedData(req)) });
};
