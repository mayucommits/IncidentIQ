import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { AppConfig } from './config/env';
import { errorHandler, notFound } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import healthRoutes from './routes/healthRoutes';
import { AppError } from './utils/AppError';
import { authenticate } from './middleware/authenticate';
import { incidentRoutes } from './routes/incidentRoutes';
import { dashboard } from './controllers/incidentController';
import { query, matchedData } from 'express-validator';
import { validate } from './middleware/validate';
import { listActions } from './services/actionService';

export function createApp(config: AppConfig) {
  const app = express();
  app.disable('x-powered-by');
  // Keep trust proxy disabled until a specific deployment proxy is configured.
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.corsOrigins.includes(origin)) callback(null, true);
        else callback(new AppError(403, 'Origin is not allowed'));
      },
    }),
  );
  app.use('/api/auth', express.json({ limit: '16kb' }));
  app.use(express.json({ limit: '64kb' }));
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes(config));
  app.use('/api/incidents', authenticate(config), incidentRoutes);
  app.get('/api/dashboard/stats', authenticate(config), dashboard);
  app.get(
    '/api/actions',
    authenticate(config),
    query('view').optional().isIn(['all', 'open', 'completed']),
    query('page').optional().isInt({ min: 1, max: 100000 }).toInt(),
    validate,
    async (req, res) => {
      res.json({ success: true, data: await listActions(res.locals.user.id, matchedData(req)) });
    },
  );
  const clientDist = path.resolve(
    __dirname,
    path.basename(__dirname) === 'dist' ? '../../client/dist' : '../client/dist',
  );
  if (config.nodeEnv !== 'test' && existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist));
    app.get('/{*path}', (req, res, next) => {
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
