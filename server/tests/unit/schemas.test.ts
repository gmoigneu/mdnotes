import { describe, it, expect } from 'vitest';
import {
  createNoteSchema,
  updateNoteSchema,
  patchNoteSchema,
  noteListQuerySchema,
} from '../../src/schemas/note.schema.js';
import {
  createCollectionSchema,
  updateCollectionSchema,
  patchCollectionSchema,
} from '../../src/schemas/collection.schema.js';
import { paginationQuerySchema } from '../../src/schemas/common.schema.js';

describe('Note Schemas', () => {
  describe('createNoteSchema', () => {
    it('should validate a valid note', () => {
      const result = createNoteSchema.safeParse({
        title: 'Test Note',
        content: '# Hello World',
      });

      expect(result.success).toBe(true);
    });

    it('should accept optional fields', () => {
      const result = createNoteSchema.safeParse({
        title: 'Test Note',
        content: '# Hello',
        collectionIds: ['col-1', 'col-2'],
        frontmatter: { tags: ['test'] },
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.collectionIds).toEqual(['col-1', 'col-2']);
      }
    });

    it('should reject missing title', () => {
      const result = createNoteSchema.safeParse({
        content: '# Hello',
      });

      expect(result.success).toBe(false);
    });

    it('should reject empty title', () => {
      const result = createNoteSchema.safeParse({
        title: '',
        content: '# Hello',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('updateNoteSchema', () => {
    it('should require all fields for full update', () => {
      const result = updateNoteSchema.safeParse({
        title: 'Updated Title',
        content: 'Updated content',
        collectionIds: [],
        frontmatter: {},
      });

      expect(result.success).toBe(true);
    });

    it('should reject partial updates', () => {
      const result = updateNoteSchema.safeParse({
        title: 'Only Title',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('patchNoteSchema', () => {
    it('should allow partial updates', () => {
      const result = patchNoteSchema.safeParse({
        title: 'New Title',
      });

      expect(result.success).toBe(true);
    });

    it('should allow updating only content', () => {
      const result = patchNoteSchema.safeParse({
        content: 'New content',
      });

      expect(result.success).toBe(true);
    });

    it('should allow empty object', () => {
      const result = patchNoteSchema.safeParse({});

      expect(result.success).toBe(true);
    });
  });

  describe('noteListQuerySchema', () => {
    it('should parse valid query params', () => {
      const result = noteListQuerySchema.safeParse({
        limit: '20',
        sortBy: 'updatedAt',
        sortOrder: 'desc',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(20);
      }
    });

    it('should use default values', () => {
      const result = noteListQuerySchema.safeParse({});

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(20);
        expect(result.data.sortOrder).toBe('desc');
      }
    });

    it('should reject invalid limit', () => {
      const result = noteListQuerySchema.safeParse({
        limit: '200',
      });

      expect(result.success).toBe(false);
    });

    it('should reject invalid sortBy', () => {
      const result = noteListQuerySchema.safeParse({
        sortBy: 'invalid',
      });

      expect(result.success).toBe(false);
    });
  });
});

describe('Collection Schemas', () => {
  describe('createCollectionSchema', () => {
    it('should validate a valid collection', () => {
      const result = createCollectionSchema.safeParse({
        name: 'My Collection',
      });

      expect(result.success).toBe(true);
    });

    it('should accept optional description', () => {
      const result = createCollectionSchema.safeParse({
        name: 'My Collection',
        description: 'A test collection',
      });

      expect(result.success).toBe(true);
    });

    it('should accept optional color', () => {
      const result = createCollectionSchema.safeParse({
        name: 'My Collection',
        color: '#FF5733',
      });

      expect(result.success).toBe(true);
    });

    it('should reject missing name', () => {
      const result = createCollectionSchema.safeParse({
        description: 'No name',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('patchCollectionSchema', () => {
    it('should allow partial updates', () => {
      const result = patchCollectionSchema.safeParse({
        name: 'New Name',
      });

      expect(result.success).toBe(true);
    });

    it('should allow updating just color', () => {
      const result = patchCollectionSchema.safeParse({
        color: '#00FF00',
      });

      expect(result.success).toBe(true);
    });
  });
});

describe('Pagination Schema', () => {
  describe('paginationQuerySchema', () => {
    it('should parse valid pagination params', () => {
      const result = paginationQuerySchema.safeParse({
        limit: '50',
        cursor: 'abc123',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(50);
        expect(result.data.cursor).toBe('abc123');
      }
    });

    it('should enforce max limit of 100', () => {
      const result = paginationQuerySchema.safeParse({
        limit: '150',
      });

      expect(result.success).toBe(false);
    });

    it('should enforce min limit of 1', () => {
      const result = paginationQuerySchema.safeParse({
        limit: '0',
      });

      expect(result.success).toBe(false);
    });
  });
});
