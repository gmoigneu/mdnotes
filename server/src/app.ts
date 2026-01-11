import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requestLogger, attachRequestId } from './middleware/request-logger.js';
import { rateLimiter } from './middleware/rate-limiter.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import routes from './routes/index.js';
import { trackRequest } from './routes/health.js';

export const createApp = () => {
  const app = express();

  // Security middleware
  app.use(helmet());
  app.use(cors());

  // Request parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Request logging and ID
  app.use(requestLogger);
  app.use(attachRequestId);

  // Rate limiting (skip for health checks)
  app.use((req, res, next) => {
    if (req.path === '/health' || req.path === '/metrics') {
      next();
      return;
    }
    rateLimiter(req, res, next);
  });

  // Track request metrics
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const success = res.statusCode < 400;
      trackRequest(duration, success);
    });
    next();
  });

  // Routes
  app.use(routes);

  // 404 handler
  app.use(notFoundHandler);

  // Error handler
  app.use(errorHandler);

  return app;
};
