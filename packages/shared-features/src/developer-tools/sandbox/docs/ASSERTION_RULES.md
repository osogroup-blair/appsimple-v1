# API Studio Reliability Layer — Assertion Rules
Location: `docs/ASSERTION_RULES.md`
Context: Defines the AST Javascript evaluation logic processed by `tests.controller.ts` (Phase 3, Sprint 2).

## Core Test Script Variables
The Sandbox engine must universally inject the following native variables into the Javascript Sandbox runtime before executing developer AST statements globally:

1. `req`: The initial outbound HTTP request parameters (`url`, `method`, `headers`, `body`).
2. `res`: The resolved Gateway response (`status`, `headers`, `body()`, `json()`).
3. `env`: The actively linked `CollectionVariable` array scoped mathematically to the executing workspace.

## Supported Assertion Patterns
The execution context mathematically enforces the **Chai.js BDD** extraction syntax universally for QA developers:

```javascript
// 1. Status Code Validation
pm.test("Should return 200 OK", function () {
    pm.response.to.have.status(200);
});

// 2. Response Time Performance
pm.test("Response time is less than 500ms", function () {
    pm.expect(pm.response.responseTime).to.be.below(500);
});

// 3. Dynamic Environment Chaining (REQ-GLOBAL-010)
pm.test("Extract Dynamic Token", function () {
    const jsonData = pm.response.json();
    pm.environment.set("auth_token", jsonData.token);
});

// 4. Schema Contract Validation (REQ-GLOBAL-009)
pm.test("Validates against production schema", function () {
    pm.response.to.have.jsonSchema(ExpectedSchema);
});
```

These structural rules dynamically inform the isolated Node `vm` module inside Sprint 2, ensuring malicious terminal escapes are mathematically contained while preserving testing robustness.
