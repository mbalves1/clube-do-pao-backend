# Task Memory: task_16.md

Keep only task-local execution context here. Do not duplicate facts that are obvious from the repository, task file, PRD documents, or git history.

## Objective Snapshot
- Most handlers were already wired by tasks 08–15. Remaining: uniform error handling, migrate the seller `order-status-updated` to `emitTo`.

## Important Decisions
- Kept current handler names (shared "keep current names" decision): `updateStatusBySeller` = spec's `advanceByBakery`, `generateOrders` = spec's `generate`. Task_17 routes already call these.
- `generateOrders` still passes `req.body.date` (optional) — a superset of the spec's no-arg `execute()`.
- `order-status-updated` emit lives in the private `emitOrderStatusUpdated(order)` (seller + courier). Filter: `m.bakeryId === order.bakeryId || (!!order.deliveryPersonId && m.deliveryPersonId === order.deliveryPersonId)`. Without the truthy guard, an unassigned order (deliveryPersonId null/undefined) would match every customer client (meta has no deliveryPersonId).
- All catches go through the private `handleError` (same as item-controller). `list` no longer returns 400 via `formatBadRequest`. `formatBadRequest` is now only used for the feed's query-parse 400.

## Learnings
- Feed query param is `date` (YYYY-MM-DD), not `serviceDate`. Unknown keys are stripped silently, so the feed falls back to its default.
- The pool (`findAvailableForDelivery`) is date-windowed, so test orders must have serviceDate ≈ today to show up.
- Verified via /tmp/t16/verify.js (fake req/res through `makeOrdersController()`, against cdp-task06-pg).

## Files / Surfaces
- src/infra/controllers/orders-controller.ts

## Errors / Corrections

## Ready for Next Run
- task_17: courier handler still reads `req.params.orderId`. Switch it to `req.params.id` together with the route change to `/orders/:id/delivery-status`.
