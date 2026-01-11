import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRouter from '../../src/routes/health.js';
import { errorHandler, notFoundHandler } from '../../src/middleware/error-handler.js';

// Create a minimal app for integration testing
function createTestApp() {
  const app = express();

  app.use(cors());
  app.use(helmet());
  app.use(express.json());

  // Mount routes (matching the actual route structure)
  app.use('/api/v1', healthRouter);

  // Not found handler
  app.use(notFoundHandler);

  // Error handler
  app.use(errorHandler);

  return app;
}

describe('API Integration', () => {
  let app: express.Express;

  beforeEach(() => {
    app = createTestApp();
  });

  describe('Health endpoints', () => {
    it('GET /api/v1/health should return 200', async () => {
      const response = await request(app).get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('ok');
    });

    it('GET /api/v1/metrics should return 200', async () => {
      const response = await request(app).get('/api/v1/metrics');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('requests');
      expect(response.body.data).toHaveProperty('latency');
    });
  });

  describe('Error handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app).get('/api/v1/unknown');

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'NOT_FOUND',
        },
      });
    });
  });

  describe('CORS', () => {
    it('should include CORS headers', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .set('Origin', 'http://localhost:3000');

      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });

  describe('Security headers', () => {
    it('should include helmet security headers', async () => {
      const response = await request(app).get('/api/v1/health');

      // Helmet sets various security headers
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });
  });
});
