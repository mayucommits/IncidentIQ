import cors from 'cors';
import express from 'express';

import { errorHandler, notFound } from './middleware/errorHandler';
import healthRoutes from './routes/healthRoutes';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
