import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import healthRouter from '../../src/routes/health.js';

describe('Health Routes', () => {
  let app: express.Express;

  beforeEach(() => {
    app = express();
    app.use('/', healthRouter);
  });

  describe('GET /health', () => {
    it('should return 200 and health status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: {
          status: 'ok',
          timestamp: expect.any(String),
        },
      });
    });

    it('should return ISO 8601 timestamp', async () => {
      const response = await request(app).get('/health');

      expect(response.body.data.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });

  describe('GET /metrics', () => {
    it('should return 200 and metrics', async () => {
      const response = await request(app).get('/metrics');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: {
          uptime: expect.any(Number),
          requests: {
            total: expect.any(Number),
            successful: expect.any(Number),
            failed: expect.any(Number),
          },
          latency: {
            avg: expect.any(Number),
            p95: expect.any(Number),
            p99: expect.any(Number),
          },
        },
      });
    });

    it('should return uptime as positive number', async () => {
      const response = await request(app).get('/metrics');

      expect(response.body.data.uptime).toBeGreaterThanOrEqual(0);
    });
  });
});
