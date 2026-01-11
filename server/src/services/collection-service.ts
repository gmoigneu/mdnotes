import { v4 as uuidv4 } from 'uuid';
import { collections, getDb } from '../lib/firebase.js';
import type { Collection, PaginatedResponse } from '../types/index.js';
import type { CreateCollectionInput, UpdateCollectionInput, PatchCollectionInput } from '../schemas/collection.schema.js';
import type { PaginationQuery } from '../schemas/common.schema.js';
import { AppError } from '../middleware/error-handler.js';

const toISOString = (timestamp: FirebaseFirestore.Timestamp | undefined): string => {
  return timestamp?.toDate().toISOString() ?? new Date().toISOString();
};

const docToCollection = (doc: FirebaseFirestore.DocumentSnapshot, noteCount?: number): Collection => {
  const data = doc.data();
  if (!data) {
    throw new AppError('NOT_FOUND', 'Collection not found');
  }
  return {
    id: doc.id,
    name: data['name'] ?? '',
    description: data['description'],
    icon: data['icon'],
    color: data['color'],
    defaultTemplateId: data['defaultTemplateId'],
    frontmatterSchema: data['frontmatterSchema'],
    createdAt: toISOString(data['createdAt']),
    updatedAt: toISOString(data['updatedAt']),
    ...(noteCount !== undefined && { noteCount }),
  };
};

export const collectionService = {
  async list(userId: string): Promise<Collection[]> {
    const snapshot = await collections.collections()
      .where('userId', '==', userId)
      .orderBy('name', 'asc')
      .get();

    // Get note counts for each collection
    const collectionDocs = snapshot.docs;
    const result: Collection[] = [];

    for (const doc of collectionDocs) {
      // Count notes in this collection
      const notesSnapshot = await collections.notes()
        .where('userId', '==', userId)
        .where('collectionIds', 'array-contains', doc.id)
        .where('trashedAt', '==', null)
        .count()
        .get();

      const noteCount = notesSnapshot.data().count;
      result.push(docToCollection(doc, noteCount));
    }

    return result;
  },

  async get(userId: string, collectionId: string): Promise<Collection> {
    const doc = await collections.collections().doc(collectionId).get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Collection not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    // Get note count
    const notesSnapshot = await collections.notes()
      .where('userId', '==', userId)
      .where('collectionIds', 'array-contains', collectionId)
      .where('trashedAt', '==', null)
      .count()
      .get();

    const noteCount = notesSnapshot.data().count;

    return docToCollection(doc, noteCount);
  },

  async create(userId: string, input: CreateCollectionInput): Promise<Collection> {
    const id = uuidv4();
    const now = new Date();

    const collectionData = {
      userId,
      name: input.name,
      description: input.description ?? null,
      icon: input.icon ?? null,
      color: input.color ?? null,
      defaultTemplateId: input.defaultTemplateId ?? null,
      frontmatterSchema: input.frontmatterSchema ?? null,
      createdAt: now,
      updatedAt: now,
    };

    await collections.collections().doc(id).set(collectionData);

    return {
      id,
      name: input.name,
      description: input.description,
      icon: input.icon,
      color: input.color,
      defaultTemplateId: input.defaultTemplateId,
      frontmatterSchema: input.frontmatterSchema,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      noteCount: 0,
    };
  },

  async update(userId: string, collectionId: string, input: UpdateCollectionInput): Promise<Collection> {
    const docRef = collections.collections().doc(collectionId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Collection not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    const now = new Date();
    const updateData = {
      name: input.name,
      description: input.description ?? null,
      icon: input.icon ?? null,
      color: input.color ?? null,
      defaultTemplateId: input.defaultTemplateId ?? null,
      frontmatterSchema: input.frontmatterSchema ?? null,
      updatedAt: now,
    };

    await docRef.update(updateData);

    // Get note count
    const notesSnapshot = await collections.notes()
      .where('userId', '==', userId)
      .where('collectionIds', 'array-contains', collectionId)
      .where('trashedAt', '==', null)
      .count()
      .get();

    return {
      id: collectionId,
      name: input.name,
      description: input.description,
      icon: input.icon,
      color: input.color,
      defaultTemplateId: input.defaultTemplateId,
      frontmatterSchema: input.frontmatterSchema,
      createdAt: toISOString(data?.['createdAt']),
      updatedAt: now.toISOString(),
      noteCount: notesSnapshot.data().count,
    };
  },

  async patch(userId: string, collectionId: string, input: PatchCollectionInput): Promise<Collection> {
    const docRef = collections.collections().doc(collectionId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Collection not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    const now = new Date();
    const updateData: Record<string, unknown> = { updatedAt: now };

    if (input.name !== undefined) updateData['name'] = input.name;
    if (input.description !== undefined) updateData['description'] = input.description;
    if (input.icon !== undefined) updateData['icon'] = input.icon;
    if (input.color !== undefined) updateData['color'] = input.color;
    if (input.defaultTemplateId !== undefined) updateData['defaultTemplateId'] = input.defaultTemplateId;
    if (input.frontmatterSchema !== undefined) updateData['frontmatterSchema'] = input.frontmatterSchema;

    await docRef.update(updateData);

    // Get note count
    const notesSnapshot = await collections.notes()
      .where('userId', '==', userId)
      .where('collectionIds', 'array-contains', collectionId)
      .where('trashedAt', '==', null)
      .count()
      .get();

    return {
      id: collectionId,
      name: input.name ?? data?.['name'] ?? '',
      description: input.description ?? data?.['description'],
      icon: input.icon ?? data?.['icon'],
      color: input.color ?? data?.['color'],
      defaultTemplateId: input.defaultTemplateId ?? data?.['defaultTemplateId'],
      frontmatterSchema: input.frontmatterSchema ?? data?.['frontmatterSchema'],
      createdAt: toISOString(data?.['createdAt']),
      updatedAt: now.toISOString(),
      noteCount: notesSnapshot.data().count,
    };
  },

  async delete(userId: string, collectionId: string): Promise<void> {
    const docRef = collections.collections().doc(collectionId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new AppError('NOT_FOUND', 'Collection not found');
    }

    const data = doc.data();
    if (data?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    const db = getDb();
    const batch = db.batch();

    // Remove collection ID from all notes
    const notesSnapshot = await collections.notes()
      .where('userId', '==', userId)
      .where('collectionIds', 'array-contains', collectionId)
      .get();

    for (const noteDoc of notesSnapshot.docs) {
      const noteData = noteDoc.data();
      const collectionIds = (noteData['collectionIds'] as string[]).filter(id => id !== collectionId);
      batch.update(noteDoc.ref, { collectionIds, updatedAt: new Date() });
    }

    // Delete the collection
    batch.delete(docRef);

    await batch.commit();
  },

  async listNotes(userId: string, collectionId: string, query: PaginationQuery): Promise<PaginatedResponse<{ id: string; title: string; updatedAt: string }>> {
    // Verify collection exists and belongs to user
    const collectionDoc = await collections.collections().doc(collectionId).get();
    if (!collectionDoc.exists) {
      throw new AppError('NOT_FOUND', 'Collection not found');
    }
    if (collectionDoc.data()?.['userId'] !== userId) {
      throw new AppError('FORBIDDEN', 'Access denied');
    }

    let q = collections.notes()
      .where('userId', '==', userId)
      .where('collectionIds', 'array-contains', collectionId)
      .where('trashedAt', '==', null)
      .orderBy(query.sortBy ?? 'updatedAt', query.sortOrder ?? 'desc')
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
    const items = docs.slice(0, query.limit).map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data['title'] ?? '',
        updatedAt: toISOString(data['updatedAt']),
      };
    });
    const lastDoc = items[items.length - 1];

    return {
      items,
      pagination: {
        nextCursor: hasMore && lastDoc ? lastDoc.id : null,
        hasMore,
      },
    };
  },
};
