# Knowledge Sync Proposal Template

Use this structure for all `docs/KNOWLEDGE_SYNC_PROPOSAL.md` outputs.

## Document Structure

```markdown
# 🔄 Knowledge Synchronization Proposal

**Trigger:** [Feature name that passed validation]
**Audit Date:** [Date]
**Status:** [Drift Detected | No Drift]

---

### Documentation Updates Required

#### `[file path]`
- **Issue:** [What is wrong or missing]
- **Proposed Update:** [Exact wording or structural change]

---

### Agent Skill Updates Required

#### `[skill file path]`
- **Issue:** [What is outdated, contradictory, or missing]
- **Proposed Update:** [Exact wording or structural change]

---

### No Changes Required (if applicable)

State explicitly if no drift was detected and why.
```

## Severity Levels

| Severity | Meaning | Action |
|---|---|---|
| **HIGH** | Documentation directly contradicts implementation | Must fix before next feature cycle |
| **MEDIUM** | Documentation is incomplete or vague about new behavior | Should fix soon |
| **LOW** | Documentation could be improved for clarity | Fix when convenient |

## Rules
- Every finding must reference a specific file and section.
- Proposed changes must be concrete — no "update the docs" without specifying what.
- The proposal is review-only. Do NOT auto-apply changes.
