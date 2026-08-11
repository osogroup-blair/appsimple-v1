# /build-feature

**Description:** Orchestrate a full feature lifecycle for one requirement.

## Steps
1. Confirm the requirement is approved and in scope.
2. Invoke `/brainstorm`.
3. Pause for architect review.
4. Invoke `/plan`.
5. Pause for architect confirmation if scope changed.
6. Invoke `/execute`.
7. Invoke `/verify`.
8. Invoke `/sync` — generate `docs/KNOWLEDGE_SYNC_PROPOSAL.md` to ensure docs and skills reflect the new feature.
9. Update `docs/STATE.md` and `docs/SUMMARY.md`.

## Guardrails
- Do not skip brainstorming.
- Do not skip planning.
- Do not skip verification.
- Do not skip knowledge sync — every validated feature must produce a sync proposal.
- Stop if ambiguity changes scope, architecture, or security posture.

## Exit Criteria
- The requirement has a visible lifecycle trail from idea to verification to knowledge sync
