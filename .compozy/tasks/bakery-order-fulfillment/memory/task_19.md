# Task Memory: task_19.md

Keep only task-local execution context here. Do not duplicate facts that are obvious from the repository, task file, PRD documents, or git history.

## Objective Snapshot
Docs (Order model + transition table + pool/feed/SSE) + swagger components (`OrderStatus`, `FulfillmentType`, `OrderItem`, `Order`, `BakeryOrdersFeed`) + E2E verification. Done.

## Important Decisions
- architecture.md already had most of the Order text (seller feature); added source-of-truth statement, timestamps, transition table with actor/endpoint, pool/feed/SSE paragraph, Item note → `usecases/shared/resolve-owner-bakery-id.ts`. No existing text said the pool reads `subscription`.
- Route swagger now `$ref`s `Order` (list, available, status, delivery-status 200) and `BakeryOrdersFeed` (feed). accept/release still return `{message}` — left as is.
- Table documents seller `READY→PICKED_UP` (PICKUP), matching code (open risk in shared memory).
- No PR created (auto-commit only, no push); E2E record is in the commit body.

## Learnings
- Full HTTP E2E without Supabase: set dummy SUPABASE env, require `dist/middlewares/auth` and replace `authMiddleware` with a header stub (`x-test-user: <supabaseUserId>:<role>`) BEFORE requiring `dist/main/app`; run `app.listen(0)` against cdp-task06-pg; SSE via `http.get /api/events`. Script used: /tmp/e2e19/e2e.js (not committed) — 42/42 checks passed, incl. concurrent accept (one 200, one 409) and subscription row unchanged.
- swagger-ui serves the spec inside `/docs/swagger-ui-init.js`.

## Files / Surfaces
docs/architecture.md, src/infra/http/swagger.ts, src/infra/http/routes/orders-routes.ts.

## Errors / Corrections

## Ready for Next Run
Feature complete. Follow-ups (from shared memory): guard/remove `GET /orders`; pool response lacks delivery window; decide seller PICKED_UP vs PRD.
