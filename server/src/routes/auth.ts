import { Router, type Request, type Response, type NextFunction } from 'express';
import { getFirebaseAuth } from '../lib/firebase.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import type { AuthenticatedRequest, ApiResponse } from '../types/index.js';
import { z } from 'zod';

const router = Router();

const verifyTokenSchema = z.object({
  token: z.string().min(1),
});

// POST /auth/verify
router.post('/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = verifyTokenSchema.safeParse(req.body);
    if (!result.success) {
      throw new AppError('VALIDATION_ERROR', 'Token is required', {
        errors: result.error.flatten().fieldErrors,
      });
    }

    const { token } = result.data;
    const auth = getFirebaseAuth();
    const decodedToken = await auth.verifyIdToken(token);

    const response: ApiResponse<{ uid: string; email?: string }> = {
      success: true,
      data: {
        uid: decodedToken.uid,
        email: decodedToken.email,
      },
    };

    res.json(response);
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError('UNAUTHORIZED', 'Invalid or expired token'));
  }
});

// GET /auth/me
router.get(
  '/me',
  authenticate as unknown as (req: Request, res: Response, next: NextFunction) => void,
  (req: Request, res: Response) => {
    const authReq = req as AuthenticatedRequest;
    const response: ApiResponse<{ uid: string; email?: string }> = {
      success: true,
      data: {
        uid: authReq.user.uid,
        email: authReq.user.email,
      },
    };
    res.json(response);
  }
);

export default router;
