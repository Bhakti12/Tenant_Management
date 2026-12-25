import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import connectDB from './config/db_connection.js';
import { CLIENT_URL, PORT } from './config/env_config.js';
import errorHandler, { AppError } from './config/error_handler.js';
import sendResponse from './config/response_handler.js';
import authRoutes from './route/auth.route.js';
import memberRoutes from './route/member.route.js';
import { ensurePermissionsSeeded } from './service/permission.service.js';

const app = express();

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res, next) => {
  try {
    return sendResponse(res, {
      statusCode: 200,
      message: 'Tenant Management API is running',
    });
  } catch (error) {
    return next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);

app.use((_req, _res, next) => {
  try {
    return next(new AppError('Route not found', 404, 'ROUTE_NOT_FOUND'));
  } catch (error) {
    return next(error);
  }
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    await ensurePermissionsSeeded();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
