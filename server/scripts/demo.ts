import { randomBytes } from 'crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { AppConfig } from '../config/env';
import { register } from '../services/authService';
import { seedDemoIncidents } from '../services/demoData';
import { User } from '../models/User';
import { Incident } from '../models/Incident';

async function main() {
  const database = await MongoMemoryServer.create();
  const config: AppConfig = {
    nodeEnv: 'development',
    port: Number(process.env.DEMO_PORT) || 5000,
    mongoUri: database.getUri('incidentiq_demo'),
    jwtSecret: randomBytes(48).toString('hex'),
    jwtExpiresInSeconds: 3600,
    corsOrigins: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://127.0.0.1:5317'],
  };
  try {
    await connectDatabase(config.mongoUri);
    await Promise.all([User.init(), Incident.init()]);
    const session = await register(
      { name: 'Alex Morgan', email: 'demo@incidentiq.local', password: 'ExploreIncidentIQ!' },
      config,
    );
    await seedDemoIncidents(session.user.id);
    const server = createApp(config).listen(config.port, '127.0.0.1', () =>
      console.log('Disposable demo API ready on port ' + config.port),
    );
    let stopping = false;
    const stop = async () => {
      if (stopping) return;
      stopping = true;
      server.close();
      await mongoose.disconnect();
      await database.stop();
    };
    process.once('SIGINT', () => {
      void stop();
    });
    process.once('SIGTERM', () => {
      void stop();
    });
    server.on('error', async () => {
      console.error('Demo port unavailable');
      await stop();
      process.exitCode = 1;
    });
  } catch {
    await mongoose.disconnect();
    await database.stop();
    throw new Error('Demo startup failed');
  }
}
void main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
