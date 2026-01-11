import { v4 as uuidv4 } from 'uuid';
import { collections, getDb } from '../lib/firebase.js';
import type { Note, PaginatedResponse } from '../types/index.js';
import type { CreateNoteInput, UpdateNoteInput, PatchNoteInput, NoteListQuery } from '../schemas/note.schema.js';
import { AppError } from '../middleware/error-handler.js';

const toISOString = (timestamp: FirebaseFirestore.Timestamp | undefined): string => {
  return timestamp?.toDate().toISOString() ?? new Date().toISOString();
};

const docToNote = (doc: FirebaseFirestore.DocumentSnapshot): Note => {
  const data = doc.data();
  if (!data) {
    throw new AppError('NOT_FOUND', 'Note not found');
  }
  return {
    id: doc.id,
    title: data['title'] ?? '',
    content: data['content'] ?? '',
    frontmatter: data['frontmatter'] ?? {},
    collectionIds: data['collectionIds'] ?? [],
    attachments: data['attachments'] ?? [],
    createdAt: toISOString(data['createdAt']),
    updatedAt: toISOString(data['updatedAt']),
    ...(data['trashedAt'] && { trashedAt: toISOString(data['trashedAt']) }),
  };
};

export const noteService = {
  async list(userId: string, query: NoteListQuery): Promise<PaginatedResponse<Note>> {
    let q = collections.notes()
      .where('userId', '==', userId)
      .where('trashedAt', '==', null)
      .orderBy(query.sortBy, query.sortOrder)
      .limit(query.limit + 1);

    if (query.collectionId) {
      q = q.where('collectionIds', 'array-contains', query.collectionId);
    }

    if (query.cursor) {
      const cursorDoc = await collections.notes().doc(query.cursor).get();
      if (cursorDoc.exists) {
        q = q.startAfter(cursorDoc);
      }
    }

    const snapshot = await q.get();
    const docs = snapshot.docs;
    const hasMore = docs.length > query.limit;
    const items = docs.slice(0, query.limit).map(docToNote);
    const lastDoc = items[items.length - 1];

    return {
      items,
      pagination: {
        nextCursor: hasMore && lastDoc ? lastDoc.id : null,
        hasMore,
      },
    };
  },

  async listTrashed(userId: string, query: NoteListQuery): Promise<PaginatedResponse<Note>> {
    let q = collections.notes()
      .where('userId', '==', userId)
      .where('trashedAt', '!=', null)
      .orderBy('trashedAt', 'desc')
      .limit(query.limit + 1);

    if (query.cursor) {
      const cursorDoc = await collections.notes().doc(query.cursor).get();
      if (cursorDoc.exists) {
        q = q.startAfter(cursorDoc);
      }
    }

    const snapshot = await q.get();
    const docs = snapshot.docs;
    const hasMore = docs.length > query.limit;
    const items = docs.slice(0, query.limit).map(docToNote);
    const lastDoc = items[items.length - 1];

    return {
      items,
      pagination: {
        nextCursor: hasMore && lastDoc ? lastDoc.id : null,
        hasMore,
      },
    };
  },

  async get(userId: string, noteId: string): Promise<Note> {
    const doc = await collections.notes().doc(noteId).get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    return docToNote(doc);
  },

  async create(userId: string, input: CreateNoteInput): Promise<Note> {
    const id = uuidv4();
    const now = new Date();

    const noteData = {
      userId,
      title: input.title,
      content: input.content,
      frontmatter: input.frontmatter,
      collectionIds: input.collectionIds,
      attachments: [],
      createdAt: now,
      updatedAt: now,
      trashedAt: null,
    };

    await collections.notes().doc(id).set(noteData);

    return {
      id,
      title: input.title,
      content: input.content,
      frontmatter: input.frontmatter,
      collectionIds: input.collectionIds,
      attachments: [],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
  },

  async update(userId: string, noteId: string, input: UpdateNoteInput, expectedUpdatedAt?: string): Promise<Note> {
    const docRef = collections.notes().doc(noteId);

    return getDb().runTransaction(async (transaction) => {
      const doc = await transaction.get(docRef);

      if (!doc.exists) {
        throw new AppError('NOT_FOUND', 'Note not found');
      }

      const data = doc.data();
      if (data?.['userId'] !== userId) {
        throw new AppError('FORBIDDEN', 'Access denied');
      }

      // Check optimistic locking
      if (expectedUpdatedAt) {
        const currentUpdatedAt = toISOString(data?.['updatedAt']);
        if (currentUpdatedAt !== expectedUpdatedAt) {
          throw new AppError('CONFLICT', 'Note was modified since you last loaded it', {
            serverUpdatedAt: currentUpdatedAt,
          });
        }
      }

      const now = new Date();
      const updateData = {
        title: input.title,
        content: input.content,
        frontmatter: input.frontmatter,
        collectionIds: input.collectionIds,
        updatedAt: now,
      };

      transaction.update(docRef, updateData);

      return {
        id: noteId,
        title: input.title,
        content: input.content,
        frontmatter: input.frontmatter,
        collectionIds: input.collectionIds,
        attachments: data?.['attachments'] ?? [],
        createdAt: toISOString(data?.['createdAt']),
        updatedAt: now.toISOString(),
        ...(data?.['trashedAt'] && { trashedAt: toISOString(data['trashedAt']) }),
      };
    });
  },

  async patch(userId: string, noteId: string, input: PatchNoteInput, expectedUpdatedAt?: string): Promise<Note> {
    const docRef = collections.notes().doc(noteId);

    return getDb().runTransaction(async (transaction) => {
      const doc = await transaction.get(docRef);

      if (!doc.exists) {
        throw new AppError('NOT_FOUND', 'Note not found');
      }

      const data = doc.data();
      if (data?.['userId'] !== userId) {
        throw new AppError('FORBIDDEN', 'Access denied');
      }

      // Check optimistic locking
      if (expectedUpdatedAt) {
        const currentUpdatedAt = toISOString(data?.['updatedAt']);
        if (currentUpdatedAt !== expectedUpdatedAt) {
          throw new AppError('CONFLICT', 'Note was modified since you last loaded it', {
            serverUpdatedAt: currentUpdatedAt,
          });
        }
      }

      const now = new Date();
      const updateData: Record<string, unknown> = { updatedAt: now };

      if (input.title !== undefined) updateData['title'] = input.title;
      if (input.content !== undefined) updateData['content'] = input.content;
      if (input.frontmatter !== undefined) updateData['frontmatter'] = input.frontmatter;
      if (input.collectionIds !== undefined) updateData['collectionIds'] = input.collectionIds;

      transaction.update(docRef, updateData);

      return {
        id: noteId,
        title: input.title ?? data?.['title'] ?? '',
        content: input.content ?? data?.['content'] ?? '',
        frontmatter: input.frontmatter ?? data?.['frontmatter'] ?? {},
        collectionIds: input.collectionIds ?? data?.['collectionIds'] ?? [],
        attachments: data?.['attachments'] ?? [],
        createdAt: toISOString(data?.['createdAt']),
        updatedAt: now.toISOString(),
        ...(data?.['trashedAt'] && { trashedAt: toISOString(data['trashedAt']) }),
      };
    });
  },

  async trash(userId: string, noteId: string): Promise<void> {
    const docRef = collections.notes().doc(noteId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    // Already trashed - idempotent
    if (data?.['trashedAt']) {
      return;
    }

    await docRef.update({
      trashedAt: new Date(),
      updatedAt: new Date(),
    });
  },

  async restore(userId: string, noteId: string): Promise<Note> {
    const docRef = collections.notes().doc(noteId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    if (!data?.['trashedAt']) {
      throw new AppError('VALIDATION_ERROR', 'Note is not in trash');
    }

    const now = new Date();
    await docRef.update({
      trashedAt: null,
      updatedAt: now,
    });

    return {
      id: noteId,
      title: data['title'] ?? '',
      content: data['content'] ?? '',
      frontmatter: data['frontmatter'] ?? {},
      collectionIds: data['collectionIds'] ?? [],
      attachments: data['attachments'] ?? [],
      createdAt: toISOString(data['createdAt']),
      updatedAt: now.toISOString(),
    };
  },

  async permanentDelete(userId: string, noteId: string): Promise<void> {
    const docRef = collections.notes().doc(noteId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Note not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    // TODO: Delete attachments from storage

    await docRef.delete();
  },
};
