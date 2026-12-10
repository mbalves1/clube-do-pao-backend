# Task Memory: task_09.md

Keep only task-local execution context here. Do not duplicate facts that are obvious from the repository, task file, PRD documents, or git history.

## Objective Snapshot
- Seller feed use case: `execute(callerSupabaseUserId, { status?: OrderStatus[]; date?: Date })`, day window in UTC, default today.

## Important Decisions
- `list-bakery-orders.ts` already existed (from seller-order-fulfillment), with a single status and a `dd-mm-yyyy` string date and no default day. Reshaped it to the spec.
- Kept the repo method `listByBakery` (shared naming decision). `BakeryOrderFilters.status` is now `OrderStatus[]`; Prisma uses `{ in }`.
- Controller `listBakeryOrders` has a temporary adapter: single-status query → `[status]`, `dd-mm-yyyy` → UTC Date. Remove it when task_15 makes the schema output `{ status: OrderStatus[], date: Date }`.

## Learnings
- Behavior change: GET /orders/bakery with no `date` now returns only today's orders (before, it returned all dates).

## Files / Surfaces
- core/usecases/orders/list-bakery-orders.ts, core/ports/orders-repository.ts, infra/repositories/prisma-orders-repository.ts, infra/controllers/orders-controller.ts

## Errors / Corrections
- `prisma` from `dist/infra/database/prisma-client` is a Proxy object, not a function.

## Ready for Next Run
- Verified at use-case level with the real Prisma repos on cdp-task06-pg (script /tmp/t09/verify.js), not over HTTP (would need a Supabase JWT).
