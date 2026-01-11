import { Router, type Request, type Response, type NextFunction } from 'express';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { searchService } from '../services/search-service.js';
import { searchQuerySchema } from '../schemas/note.schema.js';
import type { AuthenticatedRequest, ApiResponse } from '../types/index.js';

const router = Router();

// All routes require authentication
router.use(authenticate as unknown as (req: Request, res: Response, next: NextFunction) => void);

// GET /search
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const queryResult = searchQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid query parameters', {
        errors: queryResult.error.flatten().fieldErrors,
      });
    }

    const result = await searchService.search(authReq.user.uid, queryResult.data);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;
