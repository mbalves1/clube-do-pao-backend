# Task Memory: task_07.md

## Objective Snapshot
- Segmented SSE: `ClientMeta` + `emitTo`, with meta resolved per connection. `emit` is kept as broadcast. Done.

## Important Decisions
- Meta is resolved in a new `SSEController` (`src/infra/controllers/sse-controller.ts`), wired by `makeSSEController` (main factory) → `makeRoutes({ sseController })` → `makeSSERoutes(sseController)`. Routes don't instantiate repos, which matches the layering rules.
- `emit` now delegates to `emitTo(() => true, ...)`. The payload format is unchanged.
- If the client disconnects during the meta lookup (`res.closed`), it is not registered.

## Learnings
- `DeliveryUserRepository.findByUserId` takes the Prisma `User.id`, not the Supabase id, so you need `userRepository.findBySupabaseUserId` first.

## Files / Surfaces
- sse-service.ts, sse-routes.ts, routes.ts, app.ts, new sse-controller.ts + sse-controller-factory.ts, `.claude/rules/infra.md` SSE section.

## Errors / Corrections

## Ready for Next Run
- Done. Verification harness lives in /tmp/sse-verify (throwaway).
