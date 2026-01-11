import { collections } from '../lib/firebase.js';
import type { Note, PaginatedResponse } from '../types/index.js';
import type { SearchQuery } from '../schemas/note.schema.js';

const toISOString = (timestamp: FirebaseFirestore.Timestamp | undefined): string => {
  return timestamp?.toDate().toISOString() ?? new Date().toISOString();
};

export const searchService = {
  /**
   * Search notes using Firestore native queries.
   * This is a simple implementation that searches by prefix matching on title.
   * For full-text search, consider using Algolia or Typesense.
   */
  async search(userId: string, query: SearchQuery): Promise<PaginatedResponse<Note>> {
    const searchTerm = query.q.toLowerCase();

    // Firestore doesn't support full-text search natively.
    // This implementation fetches notes and filters client-side.
    // For production with many notes, use Algolia/Typesense or maintain a search index.

    let q = collections.notes()
      .where('userId', '==', userId)
      .where('trashedAt', '==', null)
      .orderBy('updatedAt', 'desc')
      .limit(200); // Fetch more to filter

    if (query.collectionId) {
      q = q.where('collectionIds', 'array-contains', query.collectionId);
    }

    const snapshot = await q.get();

    // Filter by search term in title or content
    const matchingDocs = snapshot.docs.filter(doc => {
      const data = doc.data();
      const title = (data['title'] ?? '').toLowerCase();
      const content = (data['content'] ?? '').toLowerCase();
      return title.includes(searchTerm) || content.includes(searchTerm);
    });

    // Apply pagination
    let startIndex = 0;
    if (query.cursor) {
      const cursorIndex = matchingDocs.findIndex(doc => doc.id === query.cursor);
      if (cursorIndex !== -1) {
        startIndex = cursorIndex + 1;
      }
    }

    const paginatedDocs = matchingDocs.slice(startIndex, startIndex + query.limit + 1);
    const hasMore = paginatedDocs.length > query.limit;
    const items = paginatedDocs.slice(0, query.limit).map(doc => {
      const data = doc.data();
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
