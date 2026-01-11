import { Router, type Request, type Response } from 'express';
import type { HealthStatus, Metrics, ApiResponse } from '../types/index.js';

const router = Router();

const startTime = Date.now();
let requestCount = 0;
let successCount = 0;
let failedCount = 0;
const latencies: number[] = [];

// Track request for metrics
export const trackRequest = (duration: number, success: boolean): void => {
  requestCount++;
  if (success) {
    successCount++;
  } else {
    failedCount++;
  }
  latencies.push(duration);
  // Keep only last 1000 latencies
  if (latencies.length > 1000) {
    latencies.shift();
  }
};

const percentile = (arr: number[], p: number): number => {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)] ?? 0;
};

// GET /health
router.get('/health', (_req: Request, res: Response) => {
  const response: ApiResponse<HealthStatus> = {
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  };
  res.json(response);
});

// GET /metrics
router.get('/metrics', (_req: Request, res: Response) => {
  const avgLatency = latencies.length > 0
    ? latencies.reduce((a, b) => a + b, 0) / latencies.length
    : 0;

  const response: ApiResponse<Metrics> = {
    success: true,
    data: {
      uptime: Date.now() - startTime,
      requests: {
        total: requestCount,
        successful: successCount,
        failed: failedCount,
      },
      latency: {
        avg: Math.round(avgLatency),
        p95: Math.round(percentile(latencies, 95)),
        p99: Math.round(percentile(latencies, 99)),
      },
    },
  };
  res.json(response);
});

export default router;
