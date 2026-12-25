import mongoose from 'mongoose';
import { MONGO_URI } from './env_config.js';

async function connectDB() {
  if (!MONGO_URI) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  const connection = await mongoose.connect(MONGO_URI);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}

export default connectDB;
