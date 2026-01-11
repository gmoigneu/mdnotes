import { z } from 'zod';

// Attachment schema
export const attachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
  storagePath: z.string(),
  url: z.string().url(),
});

export type Attachment = z.infer<typeof attachmentSchema>;

// Upload attachment request (file comes via multipart)
export const uploadAttachmentSchema = z.object({
  name: z.string().min(1).max(255).optional(), // Optional, defaults to original filename
});

export type UploadAttachmentInput = z.infer<typeof uploadAttachmentSchema>;
