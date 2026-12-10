# Task Memory: task_11.md

## Objective Snapshot
Courier pool = Order READY, DELIVERY, unclaimed, serviceDate in [today 00:00 UTC, +2d].

## Important Decisions
- No code change: already implemented by seller-order-fulfillment (commit 0390a81). Port method is `findAvailableForDelivery` (kept name per shared decision, not spec's `findAvailableForPickup`). `AvailableOrder` type already removed from subscribe port; use case returns `Order`.
- Delivery window join not added → follow-up recorded in shared memory.

## Learnings
- Prisma tables are mapped (`orders`, `subscription`, `delivery_people`), not `"Order"`.

## Files / Surfaces
- Verified only: src/core/usecases/orders/list-available-orders.ts, src/infra/repositories/prisma-orders-repository.ts.

## Errors / Corrections

## Ready for Next Run
- Manual check script was /tmp/t11/verify.js (dist + cdp-task06-pg); all 4 cases passed, fixtures cleaned up.
