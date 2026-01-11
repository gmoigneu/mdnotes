import type { Request, Response, NextFunction } from 'express';
import type { ErrorCode, ApiError } from '../types/index.js';
import { logger } from './request-logger.js';

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: Record<string, unknown>,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'AppError';
  }
}

const errorCodeToStatus: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  CONFLICT: 409,
  GONE: 410,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
};

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const requestId = (req as { requestId?: string }).requestId ?? 'unknown';

  if (err instanceof AppError) {
    const statusCode = err.statusCode ?? errorCodeToStatus[err.code];

    logger.warn({
      requestId,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });

    const response: ApiError = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && { details: err.details }),
      },
    };

    res.status(statusCode).json(response);
    return;
  }

  // Unexpected errors
  logger.error({
    requestId,
    error: {
      name: err.name,
      message: err.message,
      stack: err.stack,
    },
  });

  const response: ApiError = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  };

  res.status(500).json(response);
};

// 404 handler for unknown routes
export const notFoundHandler = (req: Request, res: Response): void => {
  const response: ApiError = {
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  };

  res.status(404).json(response);
};
