# Notes Capability

## Purpose
Core note management with Markdown content, flexible frontmatter, and attachment support.

## Requirements

### Requirement: Create Note
The system SHALL allow users to create new Markdown notes.

#### Scenario: Create note with title and content
- **WHEN** a user creates a note with a title and Markdown content
- **THEN** the note is saved to Firestore with a unique ID
- **AND** createdAt and updatedAt timestamps are set
- **AND** the note is immediately available in the UI

#### Scenario: Create note in collection
- **WHEN** a user creates a note and assigns it to one or more collections
- **THEN** the note's collectionIds array contains the selected collection IDs
- **AND** the note appears in each assigned collection

#### Scenario: Create note with frontmatter
- **WHEN** a user creates a note with custom frontmatter fields
- **THEN** the frontmatter is stored as a flexible JSON object
- **AND** fields match the collection's schema if defined

### Requirement: Read Note
The system SHALL allow users to view note content and metadata.

#### Scenario: View single note
- **WHEN** a user opens a note
- **THEN** the Markdown content is rendered
- **AND** frontmatter fields are displayed
- **AND** attachments are accessible

#### Scenario: View note list
- **WHEN** a user views the note list
- **THEN** notes are displayed with title and preview
- **AND** notes are sorted by updatedAt (newest first)

### Requirement: Update Note
The system SHALL allow users to edit existing notes.

#### Scenario: Update note content
- **WHEN** a user modifies a note's Markdown content
- **THEN** the content is saved to Firestore
- **AND** updatedAt timestamp is updated
- **AND** changes are reflected immediately

#### Scenario: Update note frontmatter
- **WHEN** a user modifies frontmatter fields
- **THEN** the frontmatter object is updated
- **AND** updatedAt timestamp is updated

#### Scenario: Update note collections
- **WHEN** a user adds or removes a note from collections
- **THEN** the collectionIds array is updated
- **AND** the note appears/disappears from affected collections

### Requirement: Delete Note
The system SHALL allow users to delete notes.

#### Scenario: Delete single note
- **WHEN** a user deletes a note
- **THEN** the note is removed from Firestore
- **AND** associated attachments are deleted from Firebase Storage
- **AND** the note disappears from all collections

#### Scenario: Delete confirmation
- **WHEN** a user initiates note deletion
- **THEN** a confirmation dialog is displayed
- **AND** deletion only proceeds if confirmed

### Requirement: Note Search
The system SHALL allow users to search across notes.

#### Scenario: Full-text search
- **WHEN** a user enters a search query
- **THEN** notes matching the query in title or content are returned
- **AND** results are ranked by relevance

#### Scenario: Search within collection
- **WHEN** a user searches while viewing a collection
- **THEN** results are limited to notes in that collection

#### Scenario: Empty search results
- **WHEN** no notes match the search query
- **THEN** the user is shown an empty state message

### Requirement: Attachment Upload
The system SHALL allow users to attach files to notes.

#### Scenario: Upload image attachment
- **WHEN** a user uploads an image to a note
- **THEN** the image is stored in Firebase Storage
- **AND** an Attachment record is added to the note
- **AND** the image URL is available for embedding in Markdown

#### Scenario: Upload file attachment
- **WHEN** a user uploads a non-image file
- **THEN** the file is stored in Firebase Storage
- **AND** an Attachment record with download URL is added

#### Scenario: Delete attachment
- **WHEN** a user removes an attachment from a note
- **THEN** the file is deleted from Firebase Storage
- **AND** the Attachment record is removed from the note

### Requirement: Flexible Frontmatter
The system SHALL support user-defined frontmatter schemas.

#### Scenario: Define collection schema
- **WHEN** a collection has a frontmatterSchema defined
- **THEN** notes in that collection display schema-defined fields
- **AND** required fields are validated on save

#### Scenario: Freeform frontmatter
- **WHEN** a note is not in a collection with a schema
- **THEN** users can add any key-value pairs to frontmatter
- **AND** values support string, number, boolean, date, and array types
