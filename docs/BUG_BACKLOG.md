# Bug Backlog

This document serves as a repository for non-critical, unrelated, or pending bugs discovered during `browser-validation` routines. Do not block core feature development for these issues, but ensure they are captured here for future prioritization.

## Outstanding Defects

| Bug ID | Date Found | Component / Page | Description & Reproduction Steps | Observed Behavior | Status |
|---|---|---|---|---|---|
| BUG-001 | 2026-03-17 | Example /test | 1. Open app<br>2. Hover over logo | Logo animation glitches on hover out | Mitigated (Operational) |
| BUG-002 | 2026-03-23 | Workflow Builder | 1. Open Builder<br>2. Connect nodes via drag-drop | Playwright crashes (EOF) when interacting with React Flow native canvas, possibly compounding with React duplicate keys | Deferred |
| BUG-003 | 2026-03-26 | Data Objects / User Table | 1. Open Data Objects → User → Data Rows | Table shows both truncated `UUID` column AND full `id` column — redundant | Resolved |
| BUG-004 | 2026-03-26 | spoke-object-client.ts | N/A (lint) | `FieldDef` and `SpokeMeta` types are declared but never imported by any consumer | Resolved |
| BUG-005 | 2026-03-26 | Data Objects / Template Delete | 1. Create template via BFF<br>2. Delete template via schema view | Some templates created during early testing return 404 on delete (possible tenant mismatch or stale cache) | Resolved |
| BUG-006 | 2026-03-30 | CRM Pages / Deals & Activity | 1. Open Deals Pipeline<br>2. Look for explicit 'Add Deal' button | Missing explicit CTA buttons for Deals and Activities. Current paradigm relies completely on AI Chat Overlay for object creation, limiting accessibility for non-AI users. | Resolved |
| BUG-007 | 2026-04-02 | Admin Chat Overlay | 1. Send chat message<br>2. View DOM scan tool card | Tool card title renders as `dom_undefined` instead of user-friendly text like "Scanned Elements". | Resolved |
| BUG-008 | 2026-04-02 | Admin Chat Overlay | 1. Open Chat panel<br>2. Click Context tab | Missing "Copy" to clipboard button in context accordions (e.g., Route, UI State). | Resolved |
| BUG-009 | 2026-04-02 | Admin Chat Overlay | 1. Break WS Connection | The disconnected state in the footer is subtle and lacks a manual "Reconnect" button, slowing down UX recovery. | Resolved |

## BUG-001: Dev Server and Browser Testing Infrastructure Unstable
**Description:** The local development server (\turbo run dev) crashes repeatedly during browser automated testing. The browser subagent encounters 
et::ERR_CONNECTION_REFUSED and \target closed: could not read protocol padding: EOF. \api-gateway endpoints return 500 errors and the websocket server crashes.
**Steps to Reproduce:**
1. Run \
pm run dev\ / \\turbo run dev\`n2. Launch playwright browser automation against localhost:11401 and localhost:11400
**Observed Behavior:** The node processes crash or hang, requiring a forceful kill to restart.
**Status:** Mitigated (Operational)
**Mitigation:** Use `--concurrency=1` for automation sessions and ensure browser subagent waits for page loads before interacting. Not fixable via codebase changes.
