import { z } from 'zod';
import { timestampSchema } from './common.schema.js';
import { attachmentSchema } from './attachment.schema.js';

// Note schema
export const noteSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  frontmatter: z.record(z.unknown()),
  collectionIds: z.array(z.string()),
  attachments: z.array(attachmentSchema),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  trashedAt: timestampSchema.optional(),
});

export type Note = z.infer<typeof noteSchema>;

// Create note request
export const createNoteSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().default(''),
  frontmatter: z.record(z.unknown()).default({}),
  collectionIds: z.array(z.string()).default([]),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;

// Full update (PUT)
export const updateNoteSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string(),
  frontmatter: z.record(z.unknown()),
  collectionIds: z.array(z.string()),
});

export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;

// Partial update (PATCH)
export const patchNoteSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().optional(),
  frontmatter: z.record(z.unknown()).optional(),
  collectionIds: z.array(z.string()).optional(),
});

export type PatchNoteInput = z.infer<typeof patchNoteSchema>;

// Note list query
export const noteListQuerySchema = z.object({
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().min(1).max(100)),
  cursor: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'title']).optional().default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  collectionId: z.string().optional(),
});

export type NoteListQuery = z.infer<typeof noteListQuerySchema>;

// Search query
export const searchQuerySchema = z.object({
  q: z.string().min(1),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().min(1).max(100)),
  cursor: z.string().optional(),
  collectionId: z.string().optional(),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
