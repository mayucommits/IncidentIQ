import mongoose from 'mongoose';
import os from 'node:os';

export async function connectDatabase(mongoUri: string): Promise<void> {
  mongoose.set('bufferCommands', false);
  // Explicit Node adapter avoids the driver's dynamic-import failure in Jest.
  // https://jira.mongodb.org/browse/NODE-7832
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000, runtimeAdapters: { os } });
}
