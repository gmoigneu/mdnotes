import { z } from 'zod';
import { timestampSchema, frontmatterFieldSchema } from './common.schema.js';

// Collection schema
export const collectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  defaultTemplateId: z.string().optional(),
  frontmatterSchema: z.array(frontmatterFieldSchema).optional(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  noteCount: z.number().optional(),
});

export type Collection = z.infer<typeof collectionSchema>;

// Create collection request
export const createCollectionSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  icon: z.string().max(50).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  defaultTemplateId: z.string().optional(),
  frontmatterSchema: z.array(frontmatterFieldSchema).optional(),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;

// Full update (PUT)
export const updateCollectionSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  icon: z.string().max(50).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  defaultTemplateId: z.string().optional(),
  frontmatterSchema: z.array(frontmatterFieldSchema).optional(),
});

export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;

// Partial update (PATCH)
export const patchCollectionSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  icon: z.string().max(50).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  defaultTemplateId: z.string().optional(),
  frontmatterSchema: z.array(frontmatterFieldSchema).optional(),
});

export type PatchCollectionInput = z.infer<typeof patchCollectionSchema>;
