# Project Context

## Purpose
mdnotes is an open-source (Apache v2), single-user Markdown-based note-taking application. It provides seamless note management with collections, templates, and cross-device synchronization.

## Tech Stack
- **Language**: TypeScript (all components)
- **Backend**: Firebase (Firestore, Auth, Storage)
- **Server**: Node.js 24 + Express (in `server/`)
- **Web Client**: React/Vite (in `webapp/`)
- **Desktop Client**: Electron (in `electron/`)
- **Validation**: Zod (with zod-to-openapi)
- **Testing**: Vitest (unit + integration with Firebase Emulator)

## Project Structure
```
mdnotes/
├── webapp/          # React web application
├── electron/        # Electron desktop app
├── server/          # API server with MCP integration
├── shared/          # Shared types and utilities
└── openspec/        # Specifications
```

## Project Conventions

### Code Style
- ESLint + Prettier with strict TypeScript
- Functional components with hooks (React)
- Named exports preferred
- kebab-case for files, PascalCase for components

### Architecture Patterns
- Specs-driven development via OpenSpec
- Firebase as single source of truth
- Markdown files as local cache (Electron only)
- Sync engine handles bidirectional sync
- Conflict resolution: keep both versions

### Testing Strategy
- Vitest for unit tests
- Playwright for E2E (webapp)
- Test files colocated with source

### Git Workflow
- main branch is production-ready
- Feature branches: `feature/<change-id>`
- Conventional commits

## Domain Context
- **Note**: A Markdown document with flexible frontmatter metadata
- **Collection**: A flat grouping of notes (notes can belong to multiple)
- **Template**: Predefined note structure (global or collection-scoped)
- **Attachment**: Images/files stored in Firebase Storage
- **Sync**: Bidirectional sync with conflict copy strategy

## Important Constraints
- Single-user only (no multi-tenancy)
- Offline-first for Electron app
- Real-time sync when online
- Markdown is the source format
- Flexible frontmatter schema per collection

## External Dependencies
- Firebase (Firestore, Auth, Storage)
- MCP protocol for LLM tool integration

## Design Decisions

### Domain
| Area | Decision |
|------|----------|
| Collections | Flat only (no nesting) |
| Note membership | Multiple collections per note (like labels) |
| Frontmatter | Flexible schema - users define per collection |
| Attachments | Images + files stored in Firebase Storage |
| Templates | Both global and per-collection |
| Sync conflicts | Keep both versions (create conflict copies) |
| MCP scope | Full CRUD + Search |
| Auth | Email/password only (Firebase Auth) |

### Server API
| Area | Decision |
|------|----------|
| Base URL | `/api/v1` |
| Uploads | Through server (multipart) |
| Search | Firestore native queries |
| Deletion | Trash system (30-day auto-delete) |
| Trash attachments | Move to trash folder in Storage |
| OpenAPI | Generate from Zod schemas |
| Rate limiting | Basic (1000 req/min) |
| Optimistic locking | Yes, using updatedAt via If-Match header |
| Pagination | Cursor-based, configurable limit (max 100) |
| Updates | Both PUT (full) and PATCH (partial) |
| Timestamps | ISO 8601 strings in responses |
| Logging | Structured JSON logs |

## Data Model

```typescript
// Note
interface Note {
  id: string;
  title: string;
  content: string;              // Markdown body (no frontmatter)
  frontmatter: Record<string, unknown>;  // Flexible user-defined fields
  collectionIds: string[];      // Multiple collections
  attachments: Attachment[];
  createdAt: string;            // ISO 8601
  updatedAt: string;            // ISO 8601
  trashedAt?: string;           // ISO 8601, set when in trash
  syncedAt?: string;            // ISO 8601
}

// Attachment
interface Attachment {
  id: string;
  name: string;
  type: string;                 // MIME type
  size: number;
  storagePath: string;          // Firebase Storage path
  url: string;                  // Download URL
}

// Collection
interface Collection {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  defaultTemplateId?: string;
  frontmatterSchema?: FrontmatterField[];  // Define expected fields
  createdAt: string;            // ISO 8601
  updatedAt: string;            // ISO 8601
}

// FrontmatterField (schema definition)
interface FrontmatterField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'array';
  required: boolean;
  defaultValue?: unknown;
}

// Template
interface Template {
  id: string;
  name: string;
  content: string;              // Markdown with {{variables}}
  collectionId?: string;        // null = global
  createdAt: string;            // ISO 8601
  updatedAt: string;            // ISO 8601
}
```
