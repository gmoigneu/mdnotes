# Collections Capability

## Purpose
Flat collection management for organizing notes. Notes can belong to multiple collections.

## Requirements

### Requirement: Create Collection
The system SHALL allow users to create collections for organizing notes.

#### Scenario: Create basic collection
- **WHEN** a user creates a collection with a name
- **THEN** the collection is saved to Firestore with a unique ID
- **AND** createdAt and updatedAt timestamps are set
- **AND** the collection appears in the collections list

#### Scenario: Create collection with metadata
- **WHEN** a user creates a collection with optional fields (description, icon, color)
- **THEN** all metadata is stored with the collection
- **AND** the UI displays the customized appearance

#### Scenario: Create collection with default template
- **WHEN** a user assigns a default template to a collection
- **THEN** new notes created in the collection use the template
- **AND** the defaultTemplateId is stored

### Requirement: Read Collection
The system SHALL allow users to view collections and their contents.

#### Scenario: View collections list
- **WHEN** a user views the collections list
- **THEN** all collections are displayed with name and icon
- **AND** note count per collection is shown

#### Scenario: View collection notes
- **WHEN** a user opens a collection
- **THEN** notes belonging to that collection are displayed
- **AND** notes are sorted by updatedAt (newest first)

#### Scenario: View collection settings
- **WHEN** a user views collection settings
- **THEN** name, description, icon, color, and template are displayed
- **AND** frontmatter schema (if defined) is shown

### Requirement: Update Collection
The system SHALL allow users to modify collection metadata.

#### Scenario: Update collection name
- **WHEN** a user renames a collection
- **THEN** the name is updated in Firestore
- **AND** updatedAt timestamp is updated
- **AND** the change is reflected across the UI

#### Scenario: Update collection appearance
- **WHEN** a user changes icon or color
- **THEN** the appearance is updated
- **AND** the collection list reflects the change

#### Scenario: Update frontmatter schema
- **WHEN** a user modifies the collection's frontmatter schema
- **THEN** the schema is saved
- **AND** existing notes are not retroactively validated
- **AND** new notes use the updated schema

### Requirement: Delete Collection
The system SHALL allow users to delete collections.

#### Scenario: Delete collection
- **WHEN** a user deletes a collection
- **THEN** the collection is removed from Firestore
- **AND** notes previously in the collection have that ID removed from collectionIds
- **AND** notes themselves are NOT deleted

#### Scenario: Delete confirmation
- **WHEN** a user initiates collection deletion
- **THEN** a confirmation dialog is displayed
- **AND** the user is informed that notes will not be deleted

### Requirement: Collection Frontmatter Schema
The system SHALL allow collections to define expected frontmatter fields.

#### Scenario: Define schema fields
- **WHEN** a user defines frontmatter fields for a collection
- **THEN** each field has a name, type, required flag, and optional default
- **AND** supported types are: string, number, boolean, date, array

#### Scenario: Schema enforcement on note creation
- **WHEN** a note is created in a collection with a schema
- **THEN** required fields must have values
- **AND** field values are validated against their types

#### Scenario: Schema as guidance only
- **WHEN** a note in a schema collection has additional frontmatter fields
- **THEN** the extra fields are preserved
- **AND** no validation error occurs for extra fields

### Requirement: Multi-Collection Membership
The system SHALL support notes belonging to multiple collections.

#### Scenario: Note in multiple collections
- **WHEN** a note is assigned to multiple collections
- **THEN** the note appears in each collection's note list
- **AND** changes to the note are visible in all collections

#### Scenario: Remove note from one collection
- **WHEN** a user removes a note from one of its collections
- **THEN** the collection ID is removed from collectionIds
- **AND** the note remains in other assigned collections
- **AND** if collectionIds becomes empty, the note still exists (uncategorized)
