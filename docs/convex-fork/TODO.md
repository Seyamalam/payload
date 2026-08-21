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

## Phase 2 — Core db-convex logic (Wave 2)
- [~] Schema generator: DECIDED wrapper-shape model (`{ id, createdAt, updatedAt, data }` per doc, `by_id` index). Default tables shipped in `convex/tables.ts` (kv/files/globals/global_versions/jobs). STILL NEEDED: Node-side generator that emits per-collection `payload_<slug>` + `payload_<slug>_v` table defs from Payload config for user apps
- [x] Query translation: `convex/lib/where.ts` — full operator evaluator (equals/not_equals/contains/like/not_like/in/not_in/all/exists/gt/gte/lt/lte) + sortDocs; geo operators throw; v1 strategy = bounded scan (`SCAN_LIMIT` 10k) + in-function filter

## Phase 3 — Operations (Wave 3)
- [x] Convex-side functions: collections CRUD (`convex/payload/collections.ts`), versions+drafts (`versions.ts` incl. global variants), globals (`globals.ts`), jobs atomic claim (`jobs.ts`)
- [x] Node-side adapter methods wiring to those functions (all ~30 methods real)
- [x] Versions family + queryDrafts (collections + globals)
- [x] Globals family
- [x] updateJobs atomic job claiming (single mutation)
- [ ] Localization: v1 stores data verbatim; locale/fallbackLocale resolution NOT yet implemented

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
