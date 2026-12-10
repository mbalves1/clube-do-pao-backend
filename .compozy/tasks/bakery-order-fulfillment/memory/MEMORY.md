# Workflow Memory

Keep only durable, cross-task context here. Do not duplicate facts that are obvious from the repository, PRD documents, or git history.

## Current State
- Tasks 01–19 are done; feature complete (task_19 E2E 42/42 against local pg). Most specs describe code from before seller-order-fulfillment, so compare each spec with the current code first.

## Shared Decisions
- Keep the current names, don't rename to the spec's (user decision on task_03, also applied on task_05): `order-status-transitions.ts` (`assertOrderTransition`, actors `seller`/`courier`); OrdersRepository methods `createFromSubscription`, `existsForSubscriptionAndDate`, `findByIdWithItems`, `listByBakery`, `findAvailableForDelivery`, `claim`, `release`, `updateStatus`.

## Shared Learnings
- Full HTTP E2E without Supabase: stub `authMiddleware` on `dist/middlewares/auth` (header → `req.user {id, app_metadata.role}`) before requiring `dist/main/app` (task_19).
- Run the built server locally with `node -r dotenv/config dist/main/server.js` (server.ts does not load .env).
- Dates: use UTC throughout (`Date.UTC`, `setUTCHours`, `getUTCDay`) — `dd-mm-yyyy` → `new Date(Date.UTC(y,m-1,d))` (fixed in generate use case, task_08).
- Manual verification against cdp-task06-pg: `.env` DATABASE_URL points at Supabase — always override it and assert localhost:55432 in the script.
- Manual verification scripts: ts-node fails outside repo; `npm run build` then `node` a script requiring `dist/...`.
- SSE (task_07): use `sseService.emitTo(filter, event, data)` with `ClientMeta { role, bakeryId, deliveryPersonId }` — filters from the techspec (`m.role === 'delivery'` for pool events; `m.bakeryId === order.bakeryId || m.deliveryPersonId === order.deliveryPersonId` for order events). `emit` is still broadcast; `releaseOrder` moved to `emitTo` in task_13; `advanceByCourier` moved to `emitTo` in task_14; task_16 moved the last `emit` (seller `order-status-updated`) to `emitTo`. Use a truthy guard on `order.deliveryPersonId` in the courier half of the filter, or customer clients match unassigned orders.

## Open Risks
- Seller HTTP schema keeps `PICKED_UP` (PICKUP-order confirmation `READY→PICKED_UP`, a live seller transition). This PRD's specs (task_15/16/17) assume seller = PREPARING/READY/CANCELED only. Keep PICKED_UP unless the user decides otherwise.

## Handoffs
- task_15/17: courier handler is `advanceByCourier` (task_14); courier route is now `PATCH /orders/:id/delivery-status` (task_17), so the handler reads `req.params.id`. Courier body schema is now `advanceOrderByCourierSchema` (task_15); `updateOrderSchema` is gone. Seller schema name stays `updateOrderStatusBySellerSchema`. Feed query is already CSV + `YYYY-MM-DD`→Date and the controller adapter is removed (task_15).
- Handler names stay as-is: `updateStatusBySeller` (spec `advanceByBakery`), `generateOrders` (spec `generate`) — use these in routes/swagger (task_17/19).
- Throwaway Postgres `cdp-task06-pg` on :55432 (pw `pg`, schema synced) is useful for manual verification of later tasks.
- Pool response has no delivery window (`deliveryStartAt`/`deliveryEndAt` from Subscription) — `findAvailableForDelivery` returns plain `Order`. Follow-up if couriers need it (task_11).
- `GET /orders` (unguarded list of all orders) was kept in task_17 because request.http uses it. Follow-up: guard it or remove it.
