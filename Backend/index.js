import express from 'express';
import connectDB from './config/db_connection.js';
import { PORT } from './config/env_config.js';
import errorHandler, { AppError } from './config/error_handler.js';
import sendResponse from './config/response_handler.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => {
  return sendResponse(res, {
    statusCode: 200,
    message: 'Tenant Management API is running',
  });
});

app.use((_req, _res, next) => {
  next(new AppError('Route not found', 404, 'ROUTE_NOT_FOUND'));
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
