import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { collections, getStorageBucket } from '../lib/firebase.js';
import type { Attachment } from '../types/index.js';
import { AppError } from '../middleware/error-handler.js';
import { config } from '../config/index.js';

export const attachmentService = {
  async upload(
    userId: string,
    noteId: string,
    file: Express.Multer.File,
    customName?: string
  ): Promise<Attachment> {
    // Verify note exists and belongs to user
    const noteDoc = await collections.notes().doc(noteId).get();
    if (!noteDoc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }
    if (noteDoc.data()?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    // Check file type
    if (!config.attachments.allowedTypes.includes(file.mimetype)) {
      throw new AppError('VALIDATION_ERROR', `File type ${file.mimetype} is not allowed`);
    }

    // Check file size
    if (file.size > config.attachments.maxFileSizeBytes) {
      throw new AppError('PAYLOAD_TOO_LARGE', `File size exceeds ${config.attachments.maxFileSizeBytes / 1024 / 1024}MB limit`);
    }

    const attachmentId = uuidv4();
    const ext = path.extname(file.originalname);
    const storagePath = `users/${userId}/notes/${noteId}/${attachmentId}${ext}`;

    // Upload to Firebase Storage
    const bucket = getStorageBucket();
    const fileRef = bucket.file(storagePath);

    await fileRef.save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
      },
    });

    // Make the file publicly readable (or use signed URLs for private access)
    await fileRef.makePublic();
    const url = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

    const attachment: Attachment = {
      id: attachmentId,
      name: customName ?? file.originalname,
      type: file.mimetype,
      size: file.size,
      storagePath,
      url,
    };

    // Add attachment to note
    const noteData = noteDoc.data();
    const attachments = noteData?.['attachments'] ?? [];
    attachments.push(attachment);

    await collections.notes().doc(noteId).update({
      attachments,
      updatedAt: new Date(),
    });

    return attachment;
  },

  async get(userId: string, noteId: string, attachmentId: string): Promise<Attachment> {
    const noteDoc = await collections.notes().doc(noteId).get();
    if (!noteDoc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }
    if (noteDoc.data()?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    const attachments = noteDoc.data()?.['attachments'] as Attachment[] ?? [];
    const attachment = attachments.find(a => a.id === attachmentId);

    if (!attachment) {
      throw new AppError('NOT_FOUND', 'Attachment not found');
    }

    return attachment;
  },

  async delete(userId: string, noteId: string, attachmentId: string): Promise<void> {
    const noteDoc = await collections.notes().doc(noteId).get();
    if (!noteDoc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }
    if (noteDoc.data()?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    const noteData = noteDoc.data();
    const attachments = noteData?.['attachments'] as Attachment[] ?? [];
    const attachment = attachments.find(a => a.id === attachmentId);

    if (!attachment) {
      throw new AppError('NOT_FOUND', 'Attachment not found');
    }

    // Delete from Firebase Storage
    const bucket = getStorageBucket();
    try {
      await bucket.file(attachment.storagePath).delete();
    } catch {
      // File might not exist, continue with removal from note
    }

    // Remove attachment from note
    const updatedAttachments = attachments.filter(a => a.id !== attachmentId);
    await collections.notes().doc(noteId).update({
      attachments: updatedAttachments,
      updatedAt: new Date(),
    });
  },

  async moveToTrash(userId: string, noteId: string): Promise<void> {
    const noteDoc = await collections.notes().doc(noteId).get();
    const noteData = noteDoc.data();
    const attachments = noteData?.['attachments'] as Attachment[] ?? [];

    if (attachments.length === 0) return;

    const bucket = getStorageBucket();

    for (const attachment of attachments) {
      const oldPath = attachment.storagePath;
      const newPath = oldPath.replace(`/notes/${noteId}/`, `/trash/${noteId}/`);

      try {
        await bucket.file(oldPath).move(newPath);
        attachment.storagePath = newPath;
        attachment.url = `https://storage.googleapis.com/${bucket.name}/${newPath}`;
      } catch {
        // Continue even if move fails
      }
    }

    await collections.notes().doc(noteId).update({ attachments });
  },

  async restoreFromTrash(userId: string, noteId: string): Promise<void> {
    const noteDoc = await collections.notes().doc(noteId).get();
    const noteData = noteDoc.data();
    const attachments = noteData?.['attachments'] as Attachment[] ?? [];

    if (attachments.length === 0) return;

    const bucket = getStorageBucket();

    for (const attachment of attachments) {
      const oldPath = attachment.storagePath;
      const newPath = oldPath.replace(`/trash/${noteId}/`, `/notes/${noteId}/`);

      try {
        await bucket.file(oldPath).move(newPath);
        attachment.storagePath = newPath;
        attachment.url = `https://storage.googleapis.com/${bucket.name}/${newPath}`;
      } catch {
        // Continue even if move fails
      }
    }

    await collections.notes().doc(noteId).update({ attachments });
  },
};
