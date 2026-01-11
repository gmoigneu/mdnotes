import { vi } from 'vitest';

// Mock Firebase Admin SDK
vi.mock('firebase-admin/app', () => ({
  initializeApp: vi.fn(),
  cert: vi.fn(),
  getApps: vi.fn(() => []),
}));

vi.mock('firebase-admin/firestore', () => {
  const mockCollection = vi.fn();
  const mockDoc = vi.fn();
  const mockGet = vi.fn();
  const mockSet = vi.fn();
  const mockUpdate = vi.fn();
  const mockDelete = vi.fn();
  const mockAdd = vi.fn();
  const mockWhere = vi.fn();
  const mockOrderBy = vi.fn();
  const mockLimit = vi.fn();
  const mockStartAfter = vi.fn();

  return {
    getFirestore: vi.fn(() => ({
      collection: mockCollection,
      doc: mockDoc,
      settings: vi.fn(),
      runTransaction: vi.fn(),
    })),
  };
});

vi.mock('firebase-admin/storage', () => ({
  getStorage: vi.fn(() => ({
    bucket: vi.fn(() => ({
      file: vi.fn(() => ({
        save: vi.fn(),
        delete: vi.fn(),
        move: vi.fn(),
        getSignedUrl: vi.fn(),
        exists: vi.fn(),
      })),
    })),
  })),
}));

vi.mock('firebase-admin/auth', () => ({
  getAuth: vi.fn(() => ({
    verifyIdToken: vi.fn(),
  })),
}));

// Set test environment variables
process.env['FIREBASE_PROJECT_ID'] = 'test-project';
process.env['FIREBASE_PRIVATE_KEY'] = '-----BEGIN RSA PRIVATE KEY-----\ntest\n-----END RSA PRIVATE KEY-----';
process.env['FIREBASE_CLIENT_EMAIL'] = 'test@test.iam.gserviceaccount.com';
process.env['FIREBASE_STORAGE_BUCKET'] = 'test-bucket';
