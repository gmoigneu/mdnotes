import { Router, type Request, type Response, type NextFunction } from 'express';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { noteService } from '../services/note-service.js';
import { attachmentService } from '../services/attachment-service.js';
import {
  createNoteSchema,
  updateNoteSchema,
  patchNoteSchema,
  noteListQuerySchema,
} from '../schemas/note.schema.js';
import type { AuthenticatedRequest, ApiResponse } from '../types/index.js';

const router = Router();

// All routes require authentication
router.use(authenticate as unknown as (req: Request, res: Response, next: NextFunction) => void);

// GET /notes
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const queryResult = noteListQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid query parameters', {
        errors: queryResult.error.flatten().fieldErrors,
      });
    }

    const result = await noteService.list(authReq.user.uid, queryResult.data);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// GET /notes/trash
router.get('/trash', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const queryResult = noteListQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid query parameters', {
        errors: queryResult.error.flatten().fieldErrors,
      });
    }

    const result = await noteService.listTrashed(authReq.user.uid, queryResult.data);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// POST /notes
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const bodyResult = createNoteSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid request body', {
        errors: bodyResult.error.flatten().fieldErrors,
      });
    }

    const note = await noteService.create(authReq.user.uid, bodyResult.data);

    const response: ApiResponse<typeof note> = {
      success: true,
      data: note,
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
});

// GET /notes/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const noteId = req.params['id'] as string;
    const note = await noteService.get(authReq.user.uid, noteId);

    const response: ApiResponse<typeof note> = {
      success: true,
      data: note,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// PUT /notes/:id
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const noteId = req.params['id'] as string;
    const bodyResult = updateNoteSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid request body', {
        errors: bodyResult.error.flatten().fieldErrors,
      });
    }

    const ifMatch = req.headers['if-match'] as string | undefined;
    const note = await noteService.update(authReq.user.uid, noteId, bodyResult.data, ifMatch);

    const response: ApiResponse<typeof note> = {
      success: true,
      data: note,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// PATCH /notes/:id
router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const noteId = req.params['id'] as string;
    const bodyResult = patchNoteSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new AppError('VALIDATION_ERROR', 'Invalid request body', {
        errors: bodyResult.error.flatten().fieldErrors,
      });
    }

    const ifMatch = req.headers['if-match'] as string | undefined;
    const note = await noteService.patch(authReq.user.uid, noteId, bodyResult.data, ifMatch);

    const response: ApiResponse<typeof note> = {
      success: true,
      data: note,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// DELETE /notes/:id (move to trash)
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const noteId = req.params['id'] as string;
    await noteService.trash(authReq.user.uid, noteId);
    await attachmentService.moveToTrash(authReq.user.uid, noteId);

    const response: ApiResponse<{ message: string }> = {
      success: true,
      data: { message: 'Note moved to trash' },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// POST /notes/:id/restore
router.post('/:id/restore', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const noteId = req.params['id'] as string;
    const note = await noteService.restore(authReq.user.uid, noteId);
    await attachmentService.restoreFromTrash(authReq.user.uid, noteId);

    const response: ApiResponse<typeof note> = {
      success: true,
      data: note,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// DELETE /notes/:id/permanent
router.delete('/:id/permanent', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const noteId = req.params['id'] as string;
    await noteService.permanentDelete(authReq.user.uid, noteId);

    const response: ApiResponse<{ message: string }> = {
      success: true,
      data: { message: 'Note permanently deleted' },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;
