import type { Response, NextFunction } from 'express';
import { getFirebaseAuth } from '../lib/firebase.js';
import type { AuthenticatedRequest } from '../types/index.js';
import { AppError } from './error-handler.js';

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('UNAUTHORIZED', 'Missing or invalid authorization header');
    }

    const token = authHeader.slice(7);

    if (!token) {
      throw new AppError('UNAUTHORIZED', 'Missing authentication token');
    }

    const auth = getFirebaseAuth();
    const decodedToken = await auth.verifyIdToken(token);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    // Firebase auth errors
    next(new AppError('UNAUTHORIZED', 'Invalid or expired authentication token'));
  }
};
