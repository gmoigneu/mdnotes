import { initializeApp, cert, getApps, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage, type Storage } from 'firebase-admin/storage';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { config } from '../config/index.js';

// Type alias to avoid CJS/ESM module type mismatch
type StorageBucket = ReturnType<Storage['bucket']>;

let app: App;
let db: Firestore;
let storage: Storage;
let auth: Auth;

export const initializeFirebase = (): void => {
  if (getApps().length > 0) {
    app = getApps()[0]!;
  } else {
    app = initializeApp({
      credential: cert({
        projectId: config.firebase.projectId,
        privateKey: config.firebase.privateKey,
        clientEmail: config.firebase.clientEmail,
      }),
      storageBucket: config.firebase.storageBucket,
    });
  }

  db = getFirestore(app);
  storage = getStorage(app);
  auth = getAuth(app);

  // Enable Firestore settings for better performance
  db.settings({
    ignoreUndefinedProperties: true,
  });
};

export const getDb = (): Firestore => {
  if (!db) {
    throw new Error('Firebase not initialized. Call initializeFirebase() first.');
  }
  return db;
};

export const getStorageBucket = (): StorageBucket => {
  if (!storage) {
    throw new Error('Firebase not initialized. Call initializeFirebase() first.');
  }
  return storage.bucket();
};

export const getFirebaseAuth = (): Auth => {
  if (!auth) {
    throw new Error('Firebase not initialized. Call initializeFirebase() first.');
  }
  return auth;
};

// Collection references
export const collections = {
  notes: () => getDb().collection('notes'),
  collections: () => getDb().collection('collections'),
  templates: () => getDb().collection('templates'),
} as const;
