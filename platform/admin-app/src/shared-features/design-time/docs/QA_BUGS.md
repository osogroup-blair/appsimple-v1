# Strategy Layer: Defect Tracking & Backlog

## P0 / P1 Bugs (Fixed In-Flight)
*These must be fully resolved before returning to the user.*

- [x] **P0 - Critical: Tree Selection Propagation Failure:** Selecting "Blueprint Root", "Value Streams", or "Business Objects" in the tree did not update the Authoring Canvas. Fixed by explicitly triggering `onSelect` and expanding the canvas renderer mapping configuration (`ActiveEditorRenderer`).
- [x] **P1 - High: Opaque Import Validation:** The injection engine failed with a generic "Invalid Blueprint V3 Shape" error. Re-wired it to pass the raw payload through the `blueprint-validator` to capture specific missing fields and surface them via toast.

## Backlogged Bugs & Minor Enhancements (P2-P3)
*Non-critical bugs or polish tasks to be handled in Phase 2+.*

- [x] **P2 (Design Time UX) - Handle Visibility:** The draggable handles for panel resizing are extremely thin and have low contrast, making them difficult to locate effortlessly. Enhance the CSS for `ResizableHandle` components to provide hover tooltips or larger grab hitboxes. *(Resolved: Buffed hitboxes to w-6 and added Indigo hover states in Shadcn component)*
- [x] **P2 (Global) - React Hook Mismatch in AdvancedPageBuilder:** Detected `Error: Rendered more hooks than during the previous render` via console logs when traversing older portions of the application. Not a Design-Time scope blocker, but should be triaged along with general Admin-App tech debt. *(Mitigated: Triaged source. The error originates deep inside `react-live`'s LiveProvider when sandbox execution evaluates legacy pages with invalid hook sequences. The IDE wrapper components are secure).*
