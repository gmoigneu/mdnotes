import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authenticate } from '../../src/middleware/auth.js';
import { AppError } from '../../src/middleware/error-handler.js';
import type { Request, Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../../src/types/index.js';

// Mock the firebase module
const mockVerifyIdToken = vi.fn();
vi.mock('../../src/lib/firebase.js', () => ({
  getFirebaseAuth: () => ({
    verifyIdToken: mockVerifyIdToken,
  }),
}));

describe('authenticate middleware', () => {
  const mockResponse = {} as Response;
  const mockNext = vi.fn() as NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createMockRequest = (authHeader?: string): AuthenticatedRequest => {
    return {
      headers: {
        authorization: authHeader,
      },
    } as AuthenticatedRequest;
  };

  it('should call next with UNAUTHORIZED when no authorization header', async () => {
    const mockRequest = createMockRequest();

    await authenticate(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    const error = (mockNext as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as AppError;
    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.message).toBe('Missing or invalid authorization header');
  });

  it('should call next with UNAUTHORIZED when authorization header has wrong format', async () => {
    const mockRequest = createMockRequest('InvalidFormat token123');

    await authenticate(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    const error = (mockNext as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as AppError;
    expect(error.code).toBe('UNAUTHORIZED');
  });

  it('should call next with UNAUTHORIZED when token is empty', async () => {
    const mockRequest = createMockRequest('Bearer ');

    await authenticate(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    const error = (mockNext as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as AppError;
    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.message).toBe('Missing authentication token');
  });

  it('should set user on request when token is valid', async () => {
    const mockRequest = createMockRequest('Bearer validtoken123');
    mockVerifyIdToken.mockResolvedValue({
      uid: 'user-123',
      email: 'test@example.com',
    });

    await authenticate(mockRequest, mockResponse, mockNext);

    expect(mockVerifyIdToken).toHaveBeenCalledWith('validtoken123');
    expect(mockNext).toHaveBeenCalledWith();
    expect(mockRequest.user).toEqual({
      uid: 'user-123',
      email: 'test@example.com',
    });
  });

  it('should call next with UNAUTHORIZED when token verification fails', async () => {
    const mockRequest = createMockRequest('Bearer invalidtoken');
    mockVerifyIdToken.mockRejectedValue(new Error('Token expired'));

    await authenticate(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    const error = (mockNext as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as AppError;
    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.message).toBe('Invalid or expired authentication token');
  });
});
