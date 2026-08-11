# Validation Plan: Gap 1 & Gap 2 Implementation

## Test Matrix

| Test ID | Description | Steps to Reproduce | Expected Result | Status |
|---------|-------------|-------------------|-----------------|--------|
| GAP1-001 | TriageExecutor assigns agent ownership | Code inspection: `assignedAgentId: 'orchestrator-system-default-001'` in FIX_IN_PROGRESS update | The ticket update includes `assignedAgentId` before tool execution | Pass |
| GAP1-002 | TriageExecutor resolves ticket on success | Code inspection: `nextStatus` value on success path | Success path sets `RESOLVED` not `VERIFIED` | Pass |
| GAP1-003 | TriageExecutor posts resolution comment | Code inspection: `prisma.ticketComment.create` after success | A TicketComment is created with `authorName: 'Platform Orchestrator'` and `isAiAgent: true` | Pass |
| GAP2-001 | IDE Agent user exists with Super Admin role | Login via REST API `POST /auth/login` with `ide-agent@system.local` / `idepassword123` | HTTP 200, `success: true`, role = `Super Admin`, name = `AppSimple Agent` | Pass |
| GAP2-002 | IDE Agent can post comments via API | Authenticate, then `POST /admin/support/tickets/:id/comments` with `isAiAgent: true` | HTTP 201, comment persisted in database | Pass |
| GAP2-003 | IDE Agent can update ticket status via API | Authenticate, then `PATCH /admin/support/tickets/:id/status` with `{ "status": "RESOLVED" }` | HTTP 200, ticket status updated | Pass |
| GAP2-004 | Dashboard shows "Generate Prompt" button on all unresolved tickets | Navigate to `/admin/support`, inspect ticket cards | Button reads "Generate Prompt (IDE Handoff)" and is clickable on all unresolved tickets | Pass |
| GAP2-005 | GeneratePromptModal opens with correct content | Click "Generate Prompt (IDE Handoff)" button on any ticket | Modal opens with correct ticket ID, subject, description, and API endpoint paths | Pass |
| GAP2-006 | Generated prompt contains correct API paths | Inspect the modal textarea content via JS | Contains `POST http://localhost:11400/auth/login`, `ide-agent@system.local`, and `idepassword123` | Pass |
| GAP2-007 | Copy Payload button works | Click "Copy Payload" in the modal | Button text changes to "Copied!" temporarily | Pass |
| GAP2-008 | Details page "Hand to AI" triggers prompt modal | Navigate to a ticket detail page, click "Hand to AI" | Modal opens with the generated prompt | Pass |
