# Convex Fork — TODO

Legend: `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked

## Phase 0 — Setup
- [x] Architectural analysis (db/storage/kv contracts mapped)
- [x] Branch `feat/convex-backend`
- [x] Coordination docs (MEMORY.md, TODO.md, CHECKLIST.md, AGENTS.md)

## Phase 1 — Package scaffolds (Wave 1, parallel)
- [x] `packages/db-convex`: package.json/tsconfig/exports, `Args` + `ConvexAdapter` types + module augmentation, factory via `createDatabaseAdapter`, `connect.ts` with ConvexHttpClient, convex/ function folder skeleton + placeholder schema
- [x] `packages/storage-convex`: full GeneratedAdapter over Convex file storage (modeled on storage-r2)
- [x] `packages/kv-convex`: full KVAdapter over a Convex table (modeled on kv-redis)

## Phase 2 — Core db-convex logic (Wave 2, parallel after scaffold lands)
- [ ] Schema generator: Payload flattened fields → Convex table defs + index strategy + schema.ts emitter
- [ ] Query translation: Payload `Where` tree → Convex index-range + filter predicates; sort mapping; operator coverage matrix

## Phase 3 — Operations (Wave 3)
- [ ] Convex-side functions: collections CRUD (create/find/findOne/updateOne/updateMany/upsert/deleteOne/deleteMany/count/findDistinct)
- [ ] Node-side adapter methods wiring to those functions
- [ ] Versions family + queryDrafts (collections + globals)
- [ ] Globals family
- [ ] updateJobs atomic job claiming
- [ ] Localization strategy (locale/fallbackLocale semantics)

## Phase 4 — Storage/KV integration polish
- [ ] storage-convex: multipart/large-file path, staticHandler proxying, generateURL option
- [ ] kv-convex: keys() pagination, prefix handling

## Phase 5 — Tests & verification
- [ ] Unit tests for schema generator + query translation (pure functions, vitest)
- [ ] Integration test config (`test/` style) using convexAdapter against local/self-hosted backend
- [ ] `pnpm run build:db-convex`, `build:storage-convex`, `build:kv-convex` pass
- [ ] Lint clean for new packages

## Phase 6 — Docs & fork hygiene
- [ ] README per package + root fork README section (setup: convex dev, deploy key env vars)
- [ ] License/attribution audit (LICENSE.md intact, NOTICE if needed)
- [ ] Push branch, open PR against fork main
