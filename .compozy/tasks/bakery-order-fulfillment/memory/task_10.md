# Task Memory: task_10.md

## Objective Snapshot
- Seller advance (PENDING→PREPARING→READY / CANCELED) + `order-ready` SSE to couriers on READY.

## Important Decisions
- Did NOT create `advance-order-by-bakery.ts`: `UpdateOrderStatusBySellerUseCase` (update-order-status-by-seller.ts) already does ownership + `assertOrderTransition(...,'seller', fulfillmentType)` + timestamps. Kept the existing name (shared naming decision). It also accepts `PICKED_UP` (seller pickup confirmation, ADR-003 seller feature), so input stays `OrderStatus`, not narrowed to 3 values.
- SSE emitted in the controller (`updateStatusBySeller`), not the use case — core can't import infra (check:architecture).
- `order-ready` is gated on `fulfillmentType === 'DELIVERY'` too (PICKUP orders never enter the pool). It replaces the old broadcast `order-available` on READY. `order-available` is now only for release.

## Learnings
- `order-status-updated` is still broadcast via `emit` — task_16 migrates it to `emitTo`.

## Files / Surfaces
- infra/controllers/orders-controller.ts (READY emit), core/usecases/orders/update-order-status-by-seller.ts (403 message), docs/architecture.md (SSE event name).

## Ready for Next Run
- Verified via controller + real repos on cdp-task06-pg with fake SSE clients (/tmp/t10/verify.js).
