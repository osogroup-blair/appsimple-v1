---
name: testing-framework
description: Create tests derived directly from requirement acceptance criteria, emphasizing traceability, deterministic behavior, and clear failure messages. Use for unit, integration, and verification work.
---

# Testing Framework Skill

## Workflow Position
**Upstream:** Invoked by `execution-planner` when a plan requires unit or integration test coverage.
**Downstream:** Code-level tests should pass before `browser-validation` runs end-to-end UI tests.

**Boundary with `browser-validation`:** This skill creates automated code-level tests (unit, integration). `browser-validation` validates the same feature through a live browser UI. Both are complementary: this skill verifies internal logic; `browser-validation` verifies observable user behavior.

Use this skill when implementing or verifying behavior.

## Objective
Translate acceptance criteria into trustworthy automated checks.

## Inputs
- active requirement
- acceptance criteria
- active implementation files

## Method
1. Read the acceptance criteria first.
2. Create a test case for each observable behavior.
3. Prefer deterministic setup and clear assertions.
4. Name tests so they map back to requirement intent.
5. Record any criteria that remain manual-only.

## Rules
- **Framework Missing:** Note that automated testing frameworks (Vitest/Playwright) have been purged from the repository. If unit/integration tests are requested, you MUST scaffold the runner first or defer to manual/`browser_subagent` UI validation.
- Tests must verify behavior, not internal trivia.
- Failure output should help diagnose the issue quickly.
- Keep fixtures as small as practical.
- **Port Agnosticism:** For any integration/E2E test hitting a live frontend or backend, tests MUST NOT hardcode localhost ports (e.g. `3000`, `5173`). Tests must programmatically detect the active development port by parsing `vite.config.ts`, `.env`, explicit logging, or passing `process.env.PORT` overrides.
- **Backend Payload Assertions:** When generating or evaluating tests for the API Studio or any system validating backend route payloads, you MUST enforce Chai.js syntactic expectations (e.g., `pm.response.to.have.status(200)`). Map these expectations natively into the `ASSERTION_RULES` AST context rather than relying solely on basic UI interactions or React Test Renderer outputs.
- **SANDBOX RULE**: All temporary diagnostic, test, and verification scripts MUST be created in the `.scratch/` directory. Do NOT place temporary throwaway files (like `test-*.ts`) in module production folders.

## Anti-Patterns
- tests with vague names
- assertions with no user-observable meaning
- missing edge cases that are explicitly in acceptance criteria
