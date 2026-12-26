import mongoose from 'mongoose';
import connectDB from './config/db_connection.js';
import { seedDemoData } from './service/seed.service.js';

async function runSeed() {
  try {
    await connectDB();
    await seedDemoData({ resetExisting: true });
    console.log('Database seeded successfully with 2 organizations, 6 users, and sample tickets.');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runSeed();
