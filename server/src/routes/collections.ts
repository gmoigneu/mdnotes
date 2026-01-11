import { Router, type Request, type Response, type NextFunction } from 'express';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { collectionService } from '../services/collection-service.js';
import {
  createCollectionSchema,
  updateCollectionSchema,
  patchCollectionSchema,
} from '../schemas/collection.schema.js';
import { paginationQuerySchema } from '../schemas/common.schema.js';
import type { AuthenticatedRequest, ApiResponse } from '../types/index.js';

const router = Router();

// All routes require authentication
router.use(authenticate as unknown as (req: Request, res: Response, next: NextFunction) => void);

// GET /collections
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const collections = await collectionService.list(authReq.user.uid);

    const response: ApiResponse<typeof collections> = {
      success: true,
      data: collections,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// POST /collections
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const bodyResult = createCollectionSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid request body', {
        errors: bodyResult.error.flatten().fieldErrors,
      });
    }

    const collection = await collectionService.create(authReq.user.uid, bodyResult.data);

    const response: ApiResponse<typeof collection> = {
      success: true,
      data: collection,
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
});

// GET /collections/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const collectionId = req.params['id'] as string;
    const collection = await collectionService.get(authReq.user.uid, collectionId);

    const response: ApiResponse<typeof collection> = {
      success: true,
      data: collection,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// PUT /collections/:id
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const collectionId = req.params['id'] as string;
    const bodyResult = updateCollectionSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid request body', {
        errors: bodyResult.error.flatten().fieldErrors,
      });
    }

    const collection = await collectionService.update(authReq.user.uid, collectionId, bodyResult.data);

    const response: ApiResponse<typeof collection> = {
      success: true,
      data: collection,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// PATCH /collections/:id
router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const collectionId = req.params['id'] as string;
    const bodyResult = patchCollectionSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid request body', {
        errors: bodyResult.error.flatten().fieldErrors,
      });
    }

    const collection = await collectionService.patch(authReq.user.uid, collectionId, bodyResult.data);

    const response: ApiResponse<typeof collection> = {
      success: true,
      data: collection,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// DELETE /collections/:id
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const collectionId = req.params['id'] as string;
    await collectionService.delete(authReq.user.uid, collectionId);

    const response: ApiResponse<{ message: string }> = {
      success: true,
      data: { message: 'Collection deleted' },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// GET /collections/:id/notes
router.get('/:id/notes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const collectionId = req.params['id'] as string;
    const queryResult = paginationQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid query parameters', {
        errors: queryResult.error.flatten().fieldErrors,
      });
    }

    const result = await collectionService.listNotes(authReq.user.uid, collectionId, queryResult.data);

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
