# Task Memory: task_12.md

## Objective Snapshot
- AcceptOrderUseCase on Order: courier lookup, findById, transition check, guarded claim, lost race → 409. Done.

## Important Decisions
- The use case was already on OrdersRepository/DeliveryUser/User (from seller-order-fulfillment). Only added `assertOrderTransition(order.status, 'ACCEPTED', 'courier', order.fulfillmentType)` (existing name, per shared decision).
- PICKUP guard: the transition table already rejects courier READY→ACCEPTED on PICKUP (409). Also added `fulfillmentType: 'DELIVERY'` to the `claim` `updateMany` where (race-proof).

## Learnings
- Verified with the real Prisma repos against cdp-task06-pg (script in /tmp/t12/verify.js; run with DATABASE_URL override — `.env` points at Supabase). The race test with Promise.all gives one OK and one ConflictError "Pedido já foi reivindicado". Both calls pass the transition check, so the repo guard decides.

## Files / Surfaces
- src/core/usecases/orders/accept-order.ts
- src/infra/repositories/prisma-orders-repository.ts (claim where)

## Ready for Next Run
- HTTP-level check of `POST /orders/:id/accept` needs a Supabase JWT. Only covered at the use-case level.
