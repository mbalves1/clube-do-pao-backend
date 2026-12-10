# Task Memory: task_17.md

## Objective Snapshot
Replace courier route `/orders/:orderId/:deliveryId` with `/orders/:id/delivery-status`, keep the other routes, make sure every route has auth and `@swagger` docs.

## Important Decisions
- Most routes (bakery, generate, status) and their swagger already existed from earlier tasks; only the courier route changed.
- `GET /orders` kept: `request.http` uses it. Follow-up: it lists every order with no role or owner check. Remove it or guard it later.
- Kept the current handler and schema names (`updateStatusBySeller`, `generateOrders`, `updateOrderStatusBySellerSchema`), as shared memory says. The seller enum still includes PICKED_UP.
- Added `security: bearerAuth` to swagger for `/orders`, `/available`, `/accept`, `/release` (the routes already required auth).

## Learnings
- Verify routing without a DB: set dummy SUPABASE_URL/KEY env vars, require `dist/middlewares/auth`, swap `authMiddleware` on the module export before calling `makeOrdersRoutes` (compiled CJS reads `auth_1.authMiddleware` when the routes are built), and pass a Proxy controller.
- The swagger spec can be checked directly: `require('./dist/infra/http/swagger').swaggerSpec.paths`.

## Files / Surfaces
orders-routes.ts, orders-controller.ts (`req.params.id`), order-validator.ts (comment), request.http, docs/architecture.md.

## Errors / Corrections

## Ready for Next Run
task_18: the factory already wires everything; diff it against the spec first.
