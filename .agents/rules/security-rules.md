# Security Rules

**Scope:** Always on

## Directives
1. Never add secrets to source control.
2. Prefer environment variables and secret managers for sensitive configuration.
3. Avoid destructive shell commands unless explicitly authorized by the human architect.
4. Prefer non-destructive investigation before mutation.
5. Document security-sensitive decisions in `docs/SUMMARY.md`.
6. If a task requires elevated access, pause and request confirmation.

## Minimum Expectations
- Validate input paths
- Avoid unsafe dynamic execution
- Sanitize external input
- Keep logs free of secrets and personal data
