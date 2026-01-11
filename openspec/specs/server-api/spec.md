# Server API Capability

## Purpose
REST API server for mdnotes using Node.js 24, Express, and TypeScript. Provides endpoints for notes, collections, attachments, and search with Firebase backend.

## Requirements

### Requirement: Health Check
The server SHALL expose a health check endpoint for monitoring.

#### Scenario: Health check success
- **WHEN** a GET request is made to `/health`
- **THEN** the server returns HTTP 200
- **AND** the response includes `{ "status": "ok", "timestamp": "<ISO8601>" }`
- **AND** no authentication is required

### Requirement: Metrics Endpoint
The server SHALL expose basic metrics for monitoring.

#### Scenario: Get metrics
- **WHEN** a GET request is made to `/metrics`
- **THEN** the server returns HTTP 200
- **AND** the response includes request counts, latencies, and uptime
- **AND** no authentication is required

### Requirement: Authentication Middleware
The server SHALL validate Firebase ID tokens on protected endpoints.

#### Scenario: Valid token
- **WHEN** a request includes a valid `Authorization: Bearer <token>` header
- **THEN** the server validates the token via Firebase Admin SDK
- **AND** the user ID is extracted and attached to the request context
- **AND** the request proceeds to the route handler

#### Scenario: Missing token
- **WHEN** a request to a protected endpoint lacks an Authorization header
- **THEN** the server returns HTTP 401
- **AND** the response includes error code `UNAUTHORIZED`

#### Scenario: Invalid token
- **WHEN** a request includes an expired or malformed token
- **THEN** the server returns HTTP 401
- **AND** the response includes error code `UNAUTHORIZED`

### Requirement: Rate Limiting
The server SHALL implement rate limiting to prevent abuse.

#### Scenario: Within rate limit
- **WHEN** a user makes requests within the rate limit (1000/min)
- **THEN** requests are processed normally
- **AND** rate limit headers are included in responses

#### Scenario: Rate limit exceeded
- **WHEN** a user exceeds 1000 requests per minute
- **THEN** the server returns HTTP 429
- **AND** the response includes error code `RATE_LIMITED`
- **AND** a `Retry-After` header indicates when to retry

### Requirement: Request Logging
The server SHALL log all requests in structured JSON format.

#### Scenario: Request logged
- **WHEN** any request is processed
- **THEN** a log entry is written with timestamp, requestId, method, path, statusCode, durationMs, and userId

### Requirement: Error Response Format
The server SHALL return errors in a consistent format.

#### Scenario: Error response structure
- **WHEN** any error occurs
- **THEN** the response includes `{ "success": false, "error": { "code": "<CODE>", "message": "<msg>" } }`
- **AND** validation errors include a `details` object with field-level errors

### Requirement: List Notes
The server SHALL allow listing notes with pagination and filtering.

#### Scenario: List all notes
- **WHEN** a GET request is made to `/api/v1/notes`
- **THEN** the server returns a paginated list of non-trashed notes
- **AND** notes are sorted by updatedAt descending by default

#### Scenario: Paginated list
- **WHEN** a request includes `?limit=20&cursor=abc123`
- **THEN** the server returns up to 20 notes starting after the cursor
- **AND** the response includes `pagination.nextCursor` and `pagination.hasMore`

#### Scenario: Filter by collection
- **WHEN** a request includes `?collectionId=xyz`
- **THEN** only notes in that collection are returned

### Requirement: Create Note
The server SHALL allow creating new notes.

#### Scenario: Create note with content
- **WHEN** a POST request is made to `/api/v1/notes` with title and content
- **THEN** the server creates a note in Firestore
- **AND** the response includes the created note with generated id, createdAt, and updatedAt

#### Scenario: Create note with frontmatter
- **WHEN** the request includes a frontmatter object
- **THEN** the frontmatter is stored as a flexible JSON object

#### Scenario: Create note in collections
- **WHEN** the request includes collectionIds array
- **THEN** the note is associated with those collections

#### Scenario: Validation failure
- **WHEN** required fields are missing or invalid
- **THEN** the server returns HTTP 400
- **AND** the response includes error code `VALIDATION_ERROR` with field details

### Requirement: Get Note
The server SHALL allow retrieving a single note by ID.

#### Scenario: Get existing note
- **WHEN** a GET request is made to `/api/v1/notes/:id`
- **THEN** the server returns the note with all fields including attachments

#### Scenario: Note not found
- **WHEN** the note ID does not exist
- **THEN** the server returns HTTP 404
- **AND** the response includes error code `NOT_FOUND`

#### Scenario: Get trashed note
- **WHEN** the note is in trash
- **THEN** the server returns the note with trashedAt field populated

### Requirement: Update Note (Full)
The server SHALL allow full updates via PUT with optimistic locking.

#### Scenario: Successful full update
- **WHEN** a PUT request is made to `/api/v1/notes/:id` with full note data
- **AND** the If-Match header matches the current updatedAt
- **THEN** the note is fully replaced in Firestore
- **AND** updatedAt is set to the current time

#### Scenario: Optimistic lock failure
- **WHEN** the If-Match header does not match the current updatedAt
- **THEN** the server returns HTTP 409
- **AND** the response includes error code `CONFLICT`
- **AND** details include the current serverUpdatedAt value

### Requirement: Update Note (Partial)
The server SHALL allow partial updates via PATCH with optimistic locking.

#### Scenario: Successful partial update
- **WHEN** a PATCH request is made to `/api/v1/notes/:id` with partial data
- **AND** the If-Match header matches the current updatedAt
- **THEN** only the provided fields are updated
- **AND** updatedAt is set to the current time

### Requirement: Trash Note
The server SHALL move notes to trash instead of immediate deletion.

#### Scenario: Move to trash
- **WHEN** a DELETE request is made to `/api/v1/notes/:id`
- **THEN** the note's trashedAt field is set to current time
- **AND** attachments are moved to the trash folder in Firebase Storage
- **AND** the note no longer appears in normal note listings

#### Scenario: Trash already trashed note
- **WHEN** a DELETE request is made for an already trashed note
- **THEN** the server returns HTTP 200 (idempotent)

### Requirement: Restore Note
The server SHALL allow restoring notes from trash.

#### Scenario: Restore from trash
- **WHEN** a POST request is made to `/api/v1/notes/:id/restore`
- **THEN** the trashedAt field is cleared
- **AND** attachments are moved back from trash folder
- **AND** the note appears in normal listings again

#### Scenario: Restore non-trashed note
- **WHEN** a restore request is made for a non-trashed note
- **THEN** the server returns HTTP 400
- **AND** the response indicates note is not in trash

### Requirement: Permanent Delete
The server SHALL allow permanently deleting notes.

#### Scenario: Permanent delete
- **WHEN** a DELETE request is made to `/api/v1/notes/:id/permanent`
- **THEN** the note is removed from Firestore
- **AND** all attachments are deleted from Firebase Storage
- **AND** the note cannot be recovered

### Requirement: List Trashed Notes
The server SHALL allow listing notes in trash.

#### Scenario: List trash
- **WHEN** a GET request is made to `/api/v1/notes/trash`
- **THEN** only notes with trashedAt set are returned
- **AND** results are paginated

### Requirement: Search Notes
The server SHALL allow searching notes by title and content.

#### Scenario: Search with query
- **WHEN** a GET request is made to `/api/v1/search?q=keyword`
- **THEN** notes matching the keyword in title or content are returned
- **AND** trashed notes are excluded

#### Scenario: Search in collection
- **WHEN** a search includes `?collectionId=xyz`
- **THEN** results are limited to notes in that collection

#### Scenario: Empty results
- **WHEN** no notes match the query
- **THEN** an empty items array is returned

### Requirement: Upload Attachment
The server SHALL allow uploading attachments to notes.

#### Scenario: Upload file
- **WHEN** a POST request is made to `/api/v1/notes/:id/attachments` with multipart form data
- **THEN** the file is uploaded to Firebase Storage
- **AND** an Attachment record is added to the note
- **AND** the response includes the attachment metadata with download URL

#### Scenario: File too large
- **WHEN** the file exceeds the size limit (10MB default)
- **THEN** the server returns HTTP 413
- **AND** the response includes error code `PAYLOAD_TOO_LARGE`

#### Scenario: Invalid file type
- **WHEN** the file type is not in the allowed list
- **THEN** the server returns HTTP 400
- **AND** the response indicates unsupported file type

### Requirement: Get Attachment Metadata
The server SHALL allow retrieving attachment metadata.

#### Scenario: Get attachment
- **WHEN** a GET request is made to `/api/v1/notes/:id/attachments/:attachmentId`
- **THEN** the attachment metadata is returned including download URL

### Requirement: Delete Attachment
The server SHALL allow deleting attachments from notes.

#### Scenario: Delete attachment
- **WHEN** a DELETE request is made to `/api/v1/notes/:id/attachments/:attachmentId`
- **THEN** the file is deleted from Firebase Storage
- **AND** the Attachment record is removed from the note

### Requirement: List Collections
The server SHALL allow listing all collections.

#### Scenario: List collections
- **WHEN** a GET request is made to `/api/v1/collections`
- **THEN** all collections are returned with note counts

### Requirement: Create Collection
The server SHALL allow creating collections.

#### Scenario: Create collection
- **WHEN** a POST request is made to `/api/v1/collections` with name
- **THEN** the collection is created in Firestore
- **AND** optional fields (description, icon, color, frontmatterSchema) are stored

### Requirement: Get Collection
The server SHALL allow retrieving a single collection.

#### Scenario: Get collection
- **WHEN** a GET request is made to `/api/v1/collections/:id`
- **THEN** the collection is returned with note count

### Requirement: Update Collection
The server SHALL allow updating collections via PUT or PATCH.

#### Scenario: Full update collection
- **WHEN** a PUT request is made to `/api/v1/collections/:id`
- **THEN** the collection is fully replaced

#### Scenario: Partial update collection
- **WHEN** a PATCH request is made to `/api/v1/collections/:id`
- **THEN** only provided fields are updated

### Requirement: Delete Collection
The server SHALL allow deleting collections.

#### Scenario: Delete collection
- **WHEN** a DELETE request is made to `/api/v1/collections/:id`
- **THEN** the collection is removed from Firestore
- **AND** the collection ID is removed from all notes' collectionIds arrays
- **AND** notes themselves are NOT deleted

### Requirement: List Collection Notes
The server SHALL allow listing notes in a specific collection.

#### Scenario: List collection notes
- **WHEN** a GET request is made to `/api/v1/collections/:id/notes`
- **THEN** only notes belonging to that collection are returned
- **AND** results are paginated

### Requirement: Verify Token
The server SHALL allow verifying Firebase tokens.

#### Scenario: Verify valid token
- **WHEN** a POST request is made to `/api/v1/auth/verify` with a token
- **THEN** the server validates the token
- **AND** returns user info if valid

### Requirement: Get Current User
The server SHALL allow getting current user info.

#### Scenario: Get user info
- **WHEN** an authenticated GET request is made to `/api/v1/auth/me`
- **THEN** the server returns the authenticated user's info

### Requirement: OpenAPI Documentation
The server SHALL generate OpenAPI documentation from Zod schemas.

#### Scenario: Get OpenAPI spec
- **WHEN** a GET request is made to `/api/v1/openapi.json`
- **THEN** the server returns the OpenAPI 3.0 specification
- **AND** all endpoints and schemas are documented

### Requirement: Timestamp Format
The server SHALL return timestamps in ISO 8601 format.

#### Scenario: Timestamp in response
- **WHEN** any response includes a timestamp field
- **THEN** the value is formatted as ISO 8601 string (e.g., "2024-01-15T10:30:00.000Z")
