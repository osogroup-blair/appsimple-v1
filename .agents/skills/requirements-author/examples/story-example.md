# Requirement Example

## REQ-002 — Review submitted requests
- **Status:** proposed
- **Priority:** P1
- **Persona:** Operations Reviewer
- **Theme:** Review workflow
- **Business Value:** Enables timely handling of new intake items
- **Dependencies:** REQ-001
- **Out of Scope:** Bulk edits and advanced analytics

### User Story
As an Operations Reviewer, I want to see a queue of submitted requests, so that I can process them efficiently.

### Acceptance Criteria
1. **Given** submitted requests exist, **when** the reviewer opens the queue, **then** only submitted items are shown.
2. **Given** no requests exist, **when** the reviewer opens the queue, **then** an empty state is shown.
3. **Given** a request is selected, **when** the reviewer opens it, **then** the relevant detail fields are visible.
