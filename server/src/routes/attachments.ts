import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { attachmentService } from '../services/attachment-service.js';
import { config } from '../config/index.js';
import type { AuthenticatedRequest, ApiResponse } from '../types/index.js';

const router = Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.attachments.maxFileSizeBytes,
  },
});

// All routes require authentication
router.use(authenticate as unknown as (req: Request, res: Response, next: NextFunction) => void);

// POST /notes/:noteId/attachments
router.post(
  '/:noteId/attachments',
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const noteId = req.params['noteId'] as string;

      if (!req.file) {
        throw new AppError('VALIDATION_ERROR', 'No file provided');
      }

      const customName = req.body['name'] as string | undefined;
      const attachment = await attachmentService.upload(
        authReq.user.uid,
        noteId,
        req.file,
        customName
      );

      const response: ApiResponse<typeof attachment> = {
        success: true,
        data: attachment,
      };
      res.status(201).json(response);
    } catch (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          next(new AppError('PAYLOAD_TOO_LARGE', `File size exceeds ${config.attachments.maxFileSizeBytes / 1024 / 1024}MB limit`));
          return;
        }
      }
      next(error);
    }
  }
);

// GET /notes/:noteId/attachments/:attachmentId
router.get(
  '/:noteId/attachments/:attachmentId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const noteId = req.params['noteId'] as string;
      const attachmentId = req.params['attachmentId'] as string;

      const attachment = await attachmentService.get(
        authReq.user.uid,
        noteId,
        attachmentId
      );

      const response: ApiResponse<typeof attachment> = {
        success: true,
        data: attachment,
      };
      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /notes/:noteId/attachments/:attachmentId
router.delete(
  '/:noteId/attachments/:attachmentId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const noteId = req.params['noteId'] as string;
      const attachmentId = req.params['attachmentId'] as string;

      await attachmentService.delete(
        authReq.user.uid,
        noteId,
        attachmentId
      );

      const response: ApiResponse<{ message: string }> = {
        success: true,
        data: { message: 'Attachment deleted' },
      };
      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
