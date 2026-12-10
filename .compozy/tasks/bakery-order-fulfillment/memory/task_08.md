# Task Memory: task_08.md

Keep only task-local execution context here. Do not duplicate facts that are obvious from the repository, task file, PRD documents, or git history.

## Objective Snapshot
Use case pre-existed; closed gaps: unique-race tolerance + UTC date/weekday. Done.

## Important Decisions
- Kept `execute({ date?: 'dd-mm-yyyy' })` (controller already uses it) instead of spec's `execute(targetDate?: Date)`.
- Race handled in repo: `createFromSubscription` catches Prisma P2002 → returns `null` (core can't see Prisma); use case counts null as skipped.

## Learnings
- Old `parseDate` used local midnight and repo used `getDay()` → wrong weekday off-UTC (default today = UTC midnight → previous day in BRT). Now `Date.UTC` + `getUTCDay()`.
- ts-node can't run scripts outside the repo (tsconfig moduleResolution error); run a JS script against `dist/` after `npm run build`.

## Files / Surfaces
- ports/orders-repository.ts, usecases/orders/generate-orders-from-subscriptions.ts, repositories/prisma-orders-repository.ts, repositories/prisma-subscribe-repository.ts

## Errors / Corrections

## Ready for Next Run
