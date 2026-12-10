# Task Memory: task_18.md

## Objective Snapshot
- Wire OrdersController in the factory; check routes.ts/app.ts; clean build. Done, with no code change needed.

## Important Decisions
- The factory already matched the spec (written during task_08–16): `PrismaSubscribeRepository` only goes to generate; UpdateOrdersUseCase is gone; the spec's `AdvanceOrderByBakeryUseCase` is `UpdateOrderStatusBySellerUseCase` (names kept per shared decision). No commit: no source diff.

## Learnings
- Running the server locally needs `node -r dotenv/config dist/main/server.js` (server.ts doesn't load .env; Supabase client throws at import otherwise). Pre-set DATABASE_URL wins over .env.
- Smoke without a Supabase token: require `dist/main/factories/order-controller-factory`, call handlers with mock req/res → domain 200/404 responses prove the wiring.

## Files / Surfaces
- Verified only: src/main/factories/order-controller-factory.ts, src/infra/http/routes.ts, src/main/app.ts.

## Errors / Corrections

## Ready for Next Run
- task_19: routes registered: GET /orders/bakery, PATCH /orders/:id/status, POST /orders/generate, PATCH /orders/:id/delivery-status, GET /orders/available, POST /orders/:id/accept|release (all 401 without a token).
