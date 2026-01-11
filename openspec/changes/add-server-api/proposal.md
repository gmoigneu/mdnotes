# Change: Add Server API Implementation

## Why
The mdnotes application requires a backend server to handle note/collection CRUD, attachments, search, and authentication. This establishes the core API layer that both webapp and electron clients will use.

## What Changes
- Create Express server with TypeScript
- Implement REST API endpoints for notes, collections, attachments
- Add Firebase Admin SDK integration for Firestore and Storage
- Implement authentication middleware with Firebase token validation
- Add trash system with 30-day auto-delete
- Set up Zod validation with OpenAPI generation
- Implement rate limiting and structured logging
- Add comprehensive test suite with Vitest

## Impact
- Affected specs: `server-api` (new implementation)
- Affected code: `server/` directory (new)
- Dependencies: express, firebase-admin, zod, multer, express-rate-limit
