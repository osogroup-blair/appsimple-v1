---
name: browser-validation
description: Execute UI test cases and validate feature implementations via browser automation, requiring debugging on failure and logging unrelated discovered bugs into a backlog.
---

# Browser Validation Skill

## Workflow Position
**Upstream:** Invoked by `execution-planner` in two distinct phases:
  1. During **planning** — to generate test cases in `VALIDATION_PLAN.md` before code is written.
  2. During **verification** — to execute those test cases via a `browser_subagent` after code is complete.

**Downstream:** Triggers `knowledge-synchronizer` — once all core test cases pass, the knowledge sync step must run.

**Boundary with `testing-framework`:** `testing-framework` handles unit and integration tests (code-level, deterministic). This skill handles UI and end-to-end validation via a live browser. Both may be used together within a single plan.

## Purpose
This skill ensures quality assurance (QA) as a fundamental part of the development loop. You are not just writing code; you act as a QA engineer who rigorously tests their own work using actual Browser UI verification.

## Core Directives

1. **Test Before Execution (Scoping)**
   - When scoping a new feature (e.g., during the `execution-planner` phase), you MUST generate a list of exact Browser Test Cases.
   - Save/Update these in the specific tracking file: `docs/VALIDATION_PLAN.md`.
   - The test plan MUST follow this table format: `| Test ID | Description | Steps to Reproduce | Expected Result | Status |`
   - Initial status for new tests should be `Pending`.

2. **Authentication & Session Injection (STRICT MANDATE)**
   - Subagents tend to fall into login loops or guess incorrect credentials. You MUST enforce deterministic behavior.
   - Whenever a task requires the `browser_subagent` to test an authenticated route or log in through the UI, you MUST use the following deterministic **IDE Agent Super Admin** profile by default:
     - **Email:** `ide-agent@system.local`
     - **Password:** `idepassword123`
   - These credentials belong to a globally seeded Super Admin user (`AppSimple Agent`) that has unrestricted platform permissions. This is the canonical identity for all autonomous testing and API interaction.
   - **Only** use different credentials if the specific test plan explicitly requires testing under an alternate role or user context.
   - You must mandate the subagent type these *slowly* and explicitly without trying to auto-fill.

3. **Environment & Port Discovery (STRICT MANDATE)**
   - **NEVER** assume application ports are `3000`, `5173`, `3500`, or `5000`. Hardcoding generic ports is the leading cause of `EOF` or `Connection Refused` failures in the subagent.
   - For this specific project, the active development ports are fixed. You MUST ALWAYS map tests to the correct application context:
     - **Admin Application (Platform Hub):** `http://localhost:11401` -> Use this when testing Platform governance, global settings, and Blueprint Design-Time creation/management.
     - **Spoke Template Application:** `http://localhost:11404` -> Use this when testing the actual tenant/spoke application running the generated blueprints (e.g., Runtime CRMs, Data Objects).
     - **API Gateway:** `http://localhost:11400`
   - You MUST explicitly include these exact URLs in the `Task` description sent to the `browser_subagent`. If testing the Admin Hub, explicitly use `http://localhost:11401`. If testing a Spoke runtime feature, explicitly use `http://localhost:11404`.

4. **Validation (Testing Phase)**
   - After writing the code for an implementation or phase, you MUST deploy a `browser_subagent` to execute the specific test cases tracked in `docs/VALIDATION_PLAN.md`.
   - You MUST pass the exact "Steps to Reproduce" and "Expected Result" straight from `VALIDATION_PLAN.md` into the subagent's prompt task.

5. **Autonomous Remediation (Debug Loop)**
   - If the `browser_subagent` reports a failure on the core test case:
     1. Analyze the DOM/Console logs or the provided error descriptions.
     2. Formulate a fix and modify the code.
     3. RE-RUN the subagent validation. 
   - You may NOT mark the implementation phase as complete or update the status in `VALIDATION_PLAN.md` to `Pass` until the core test case passes.

6. **Defect Management (Bug Backlog)**
   - While debugging or running the core test, if the subagent discovers edge-case bugs, UI imperfections, or errors **unrelated** to the core test case feature:
     1. Do NOT let it block the current feature release if it isn't critical.
     2. You MUST use the **Bug Reporter Widget** in the bottom right corner of the UI to capture the bug.
     3. Click the Bug icon in the Application floating action button.
     4. Fill in the "Subject", "Expected vs Actual Behavior", and "Steps to Reproduce".
     5. Allow the automated contextual screenshot to be captured.
     6. Submit the bug report via the UI.
     7. **Never** just append to a text file. All bug logs must go through the UI widget.

7. **SANDBOX RULE (No Diagnostic Clutter)**
   - If you or the subagent need to create temporary scripts, test payloads, or debugging snapshots to diagnose a failing test, they MUST be placed in the `.scratch/` directory. NEVER pollute production folders with temporary files.

## Login Page Selectors (Stable)
Whenever a subagent needs to log in, you MUST mandate it uses these exact stable selectors to avoid input flake:

| Element | Selector |
|---------|----------|
| Email input | `[data-testid="login-email"]` |
| Password input | `[data-testid="login-password"]` |
| Submit button | `[data-testid="login-submit"]` |
| Form ready wait-state | `[data-testid="login-page"][data-ready="true"]` |

## File References
- **Test Tracking**: `docs/VALIDATION_PLAN.md`
- **Backlog**: `docs/BUG_BACKLOG.md`
