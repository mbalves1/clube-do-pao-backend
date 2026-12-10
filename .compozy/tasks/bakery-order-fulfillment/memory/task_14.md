# Task Memory: task_14.md

## Objective Snapshot
- AdvanceOrderByCourierUseCase replaces UpdateOrdersUseCase: courier = caller, ownership, ACCEPTED→PICKED_UP→DELIVERED, timestamps, Order only. Done.

## Important Decisions
- The old use case already wrote only `Order` (no subscription double-write left). The real gap was: rename (`git mv`), new signature `execute(caller, orderId, toStatus: 'PICKED_UP'|'DELIVERED')`, drop the URL `deliveryId` check (ownership via `order.deliveryPersonId` covers it).
- Uses `assertOrderTransition(..., 'courier', fulfillmentType)` (current names, per shared decision).
- Controller handler renamed `updateOrder` → `advanceByCourier` and switched to `emitTo(bakeryId match || deliveryPersonId match, 'order-status-updated', {orderId, bakeryId, deliveryPersonId, status})` ahead of task_16. Route path is still `/orders/:orderId/:deliveryId` (task_17); controller ignores `deliveryId`.

## Learnings
- `Subscription` has no `updatedAt` — compare whole rows to assert "untouched".
- Verified through `makeOrdersController()` with a fake req/res (/tmp/t14/verify.js) against cdp-task06-pg.

## Files / Surfaces
- src/core/usecases/orders/advance-order-by-courier.ts (was update-orders.ts)
- src/infra/controllers/orders-controller.ts, src/main/factories/order-controller-factory.ts, src/infra/http/routes/orders-routes.ts (callback only), order-status-transitions.ts (comment)

## Ready for Next Run
- task_15: `updateOrderSchema` still allows CANCELED (gives 409 at runtime); replace with `advanceOrderByCourierSchema` (PICKED_UP|DELIVERED).
- task_17: route → `PATCH /orders/:id/delivery-status`; controller reads `req.params.orderId` — switch to `req.params.id` then.
