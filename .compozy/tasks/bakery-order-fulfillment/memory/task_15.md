# Task Memory: task_15.md

Keep only task-local execution context here. Do not duplicate facts that are obvious from the repository, task file, PRD documents, or git history.

## Objective Snapshot
- Zod schemas for courier advance, seller advance, bakery feed query. Done.

## Important Decisions
- Courier: `updateOrderSchema` renamed to `advanceOrderByCourierSchema`, `['PICKED_UP','DELIVERED']` (CANCELED dropped → 400 instead of 409).
- Seller: kept `updateOrderStatusBySellerSchema` (matches `UpdateOrderStatusBySellerUseCase`), keeping `PICKED_UP`. The spec's `advanceOrderByBakerySchema` would reject PICKED_UP, which would make the live seller PICKUP transition `READY→PICKED_UP` unreachable over HTTP. Flagged to the user.
- Feed: `status` is CSV → `OrderStatus[]` (min 1); `date` is `YYYY-MM-DD` → UTC midnight `Date`, with a round-trip check so `2026-02-30` is rejected (V8 rolls it over otherwise). Repeated `?status=a&status=b` (array) → 400; only CSV is supported.

## Learnings
- `validateSchema` only validates `req.body`, so the feed query stays as `safeParse(req.query)` in the controller.

## Files / Surfaces
- `src/infra/http/validators/order-validator.ts`, `orders-controller.ts` (feed adapter removed, passes `result.data`), `orders-routes.ts` (import + swagger for courier enum and feed query params).

## Errors / Corrections

## Ready for Next Run
- Done. Verification script: /tmp/t15/v.js `<dist validator path>`.
