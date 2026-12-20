import path from 'path';
import dotenv from 'dotenv';

// npm scripts run from the server directory in both development and production.
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import app from './app';
import { connectDatabase } from './config/db';

const port = Number(process.env.PORT) || 5000;

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(port, () => {
      console.log(`IncidentIQ API listening on port ${port}`);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown database connection error';
    console.error('Unable to connect to MongoDB. Server not started.', message);
    process.exit(1);
  }
}

void startServer();
