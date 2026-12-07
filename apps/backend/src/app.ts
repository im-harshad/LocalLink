import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { INITIAL_MAHARASHTRA_LOCATIONS } from '@locallink/shared';
import { corsOrigins, env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { openApiSpec } from './config/openapi.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { providersRouter } from './modules/providers/providers.routes.js';
import { servicesRouter } from './modules/services/services.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { reviewsRouter } from './modules/reviews/reviews.routes.js';
import { messagesRouter } from './modules/messages/messages.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { subscriptionsRouter } from './modules/subscriptions/subscriptions.routes.js';
import { complaintsRouter } from './modules/complaints/complaints.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || corsOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: true,
    }),
  );

  app.use(compression());
  app.use(cookieParser());

  // Raw body preserved for webhook signature verification
  app.use(
    '/api/v1/subscriptions/webhook',
    express.raw({ type: 'application/json' }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Serve ONLY public uploads (never PRIVATE_DOCS_DIR)
  app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR)));

  app.use('/api/v1', apiRateLimiter);

  app.get('/api/v1/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return res.status(200).json({
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
      });
    } catch (err) {
      const errCode = (err as { code?: string; name?: string })?.code || (err as Error)?.name || 'DB_ERROR';
      const safeDetail = ((err as Error)?.message ?? '')
        .replace(/(postgresql|postgres|mysql):\/\/[^@\s]+@/gi, '$1://***@')
        .slice(0, 300);
      console.error('Healthcheck DB error:', errCode, safeDetail);
      return res.status(503).json({
        success: false,
        status: 'unhealthy',
        code: errCode,
        detail: safeDetail,
        message: 'Database connection unavailable',
      });
    }
  });

  app.get('/api/v1/locations', (_req, res) => {
    return res.status(200).json({
      success: true,
      data: INITIAL_MAHARASHTRA_LOCATIONS,
    });
  });

  app.get('/api/v1/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Domain Routers
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/categories', categoriesRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/providers', providersRouter);
  app.use('/api/v1/services', servicesRouter);
  app.use('/api/v1/bookings', bookingsRouter);
  app.use('/api/v1/reviews', reviewsRouter);
  app.use('/api/v1/messages', messagesRouter);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/subscriptions', subscriptionsRouter);
  app.use('/api/v1/plans', subscriptionsRouter);
  app.use('/api/v1/complaints', complaintsRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
