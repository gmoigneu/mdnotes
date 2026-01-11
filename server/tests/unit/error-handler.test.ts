import { describe, it, expect, vi } from 'vitest';
import { AppError, errorHandler } from '../../src/middleware/error-handler.js';
import type { Request, Response, NextFunction } from 'express';

describe('AppError', () => {
  it('should create an error with code and message', () => {
    const error = new AppError('NOT_FOUND', 'Resource not found');

    expect(error.code).toBe('NOT_FOUND');
    expect(error.message).toBe('Resource not found');
    expect(error.name).toBe('AppError');
  });

  it('should include details when provided', () => {
    const error = new AppError('VALIDATION_ERROR', 'Invalid input', {
      field: 'email',
      reason: 'Invalid format',
    });

    expect(error.details).toEqual({
      field: 'email',
      reason: 'Invalid format',
    });
  });

  it('should allow optional statusCode override', () => {
    const error = new AppError('VALIDATION_ERROR', 'test', undefined, 422);

    expect(error.statusCode).toBe(422);
  });
});

describe('errorHandler middleware', () => {
  const mockRequest = {} as Request;
  const mockNext = vi.fn() as NextFunction;

  const createMockResponse = () => {
    const res: Partial<Response> = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    return res as Response;
  };

  it('should handle AppError correctly', () => {
    const mockResponse = createMockResponse();
    const error = new AppError('NOT_FOUND', 'Note not found');

    errorHandler(error, mockRequest, mockResponse, mockNext);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Note not found',
      },
    });
  });

  it('should include details in response when present', () => {
    const mockResponse = createMockResponse();
    const error = new AppError('VALIDATION_ERROR', 'Invalid input', {
      errors: { email: ['Required'] },
    });

    errorHandler(error, mockRequest, mockResponse, mockNext);

    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: { errors: { email: ['Required'] } },
      },
    });
  });

  it('should use correct status code for each error code', () => {
    const testCases: Array<{ code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT', expectedStatus: number }> = [
      { code: 'UNAUTHORIZED', expectedStatus: 401 },
      { code: 'FORBIDDEN', expectedStatus: 403 },
      { code: 'NOT_FOUND', expectedStatus: 404 },
      { code: 'CONFLICT', expectedStatus: 409 },
    ];

    for (const { code, expectedStatus } of testCases) {
      const mockResponse = createMockResponse();
      const error = new AppError(code, 'test');

      errorHandler(error, mockRequest, mockResponse, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(expectedStatus);
    }
  });

  it('should handle unknown errors as INTERNAL_ERROR', () => {
    const mockResponse = createMockResponse();
    const error = new Error('Something went wrong');

    errorHandler(error, mockRequest, mockResponse, mockNext);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  });
});
