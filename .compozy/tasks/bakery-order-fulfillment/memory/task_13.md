# Task Memory: task_13.md

## Objective Snapshot
- ReleaseOrderUseCase on Order: courier lookup, ownership check, transition check, guarded release, SSE `order-available` only to delivery clients. Done.

## Important Decisions
- The use case was already on OrdersRepository (from seller-order-fulfillment). Replaced the hand-written `status !== 'ACCEPTED'` check with `assertOrderTransition(order.status, 'READY', 'courier', order.fulfillmentType)`.
- Ownership is checked before the transition. So releasing an order that is already READY (deliveryPersonId null) gives 403, not 409. PICKED_UP gives 409 `InvalidOrderStatusTransitionError` (a ConflictError subclass).
- Controller `releaseOrder`: `emit` → `emitTo((m) => m.role === 'delivery', 'order-available', released)`. Done here, ahead of task_16.

## Learnings
- Verified against cdp-task06-pg with /tmp/t13/verify.js (real Prisma repos + sseService with fake res that needs `setHeader`/`flushHeaders`/`on`/`write`).

## Files / Surfaces
- src/core/usecases/orders/release-order.ts
- src/infra/controllers/orders-controller.ts (releaseOrder emit)

## Ready for Next Run
- HTTP-level check needs a Supabase JWT. Only covered at the use-case level.
