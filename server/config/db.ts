import mongoose from 'mongoose';

export async function connectDatabase(): Promise<void> {
  const { MONGO_URI } = process.env;

  if (!MONGO_URI) {
    console.warn('MONGO_URI is not configured. Starting without a database connection.');
    return;
  }

  await mongoose.connect(MONGO_URI);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
