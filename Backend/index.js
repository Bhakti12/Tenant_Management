import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import connectDB from './config/db_connection.js';
import { CLIENT_URL, PORT, SEED_ON_STARTUP } from './config/env_config.js';
import errorHandler, { AppError } from './config/error_handler.js';
import sendResponse from './config/response_handler.js';
import swaggerSpec from './config/swagger_config.js';
import authRoutes from './route/auth.route.js';
import eventRoutes from './route/event.route.js';
import memberRoutes from './route/member.route.js';
import organizationRoutes from './route/organization.route.js';
import ticketRoutes from './route/ticket.route.js';
import { ensureRbacSeeded } from './service/permission.service.js';
import { seedDemoData } from './service/seed.service.js';
import { startSlaWorker } from './service/sla_worker.service.js';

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

app.get('/api-docs.json', (_req, res, next) => {
  try {
    return res.status(200).json(swaggerSpec);
  } catch (error) {
    return next(error);
  }
});

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
    },
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/tickets', ticketRoutes);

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
    await ensureRbacSeeded();
    if (SEED_ON_STARTUP) {
      const seeded = await seedDemoData({ resetExisting: false });
      if (seeded) {
        console.log('Seeded initial demo organizations, users, and tickets.');
      }
    }
    await startSlaWorker();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
