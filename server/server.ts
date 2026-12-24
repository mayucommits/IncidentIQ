import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Server } from 'http';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { validateEnvironment } from './config/env';
import { User } from './models/User';
import { Incident } from './models/Incident';

// Resolve the same server/.env from source and compiled output.
const envDirectory = path.basename(__dirname) === 'dist' ? path.dirname(__dirname) : __dirname;
dotenv.config({ path: path.join(envDirectory, '.env'), quiet: true });

let server: Server | undefined;
let stopping = false;

async function shutdown(exitCode = 0): Promise<void> {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();
  try {
    if (server?.listening)
      await new Promise<void>((resolve, reject) =>
        server!.close((error) => (error ? reject(error) : resolve())),
      );
    await mongoose.disconnect();
    process.exitCode = exitCode;
  } catch {
    process.exitCode = 1;
  } finally {
    clearTimeout(deadline);
  }
}

async function startServer(): Promise<void> {
  let config;
  try {
    config = validateEnvironment(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Invalid environment configuration');
    process.exitCode = 1;
    return;
  }
  try {
    await connectDatabase(config.mongoUri);
    await User.init(); // Build the unique email index before accepting requests.
    await Incident.init();
    server = createApp(config).listen(config.port, () =>
      console.log(`IncidentIQ API listening on port ${config.port}; MongoDB connected`),
    );
    server.on('error', () => {
      console.error('HTTP server failed to listen');
      void shutdown(1);
    });
    process.once('SIGINT', () => {
      void shutdown();
    });
    process.once('SIGTERM', () => {
      void shutdown();
    });
  } catch {
    console.error(
      'Database startup failed. Check MongoDB availability, credentials, and network access.',
    );
    await shutdown(1);
  }
}

void startServer();
