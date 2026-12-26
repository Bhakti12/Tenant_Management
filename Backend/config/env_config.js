import dotenv from 'dotenv';

dotenv.config();

export const PORT = process.env.PORT || 3000;
export const MONGO_URI = process.env.MONGO_URI;
export const JWT_SECRET = process.env.JWT_SECRET || 'tenant_management_dev_secret_key';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
export const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
export const SEED_ON_STARTUP = process.env.SEED_ON_STARTUP === 'true';
export const SLA_TIME_LIMIT_MINUTES = Number(process.env.SLA_TIME_LIMIT_MINUTES) || 5;
export const SLA_POLL_INTERVAL_MS = Number(process.env.SLA_POLL_INTERVAL_MS) || 5000;

export default {
  PORT,
  MONGO_URI,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  CLIENT_URL,
  NODE_ENV,
  COOKIE_SECURE,
  SEED_ON_STARTUP,
  SLA_TIME_LIMIT_MINUTES,
  SLA_POLL_INTERVAL_MS,
};
