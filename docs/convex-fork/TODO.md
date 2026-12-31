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

- [x] Schema generator: DECIDED wrapper-shape model (`{ id, createdAt, updatedAt, data }` per doc, `by_payload_id` index). Default tables shipped in `convex/tables.ts` (kv/files/globals/global*versions/jobs). Node-side generator `generateConvexSchema({ config })` in `src/generateSchema.ts` emits per-collection `payload*<slug>`+`payload\_<slug>\_v`table defs (promotes top-level scalar fields as optional indexed columns; deterministic 32-index truncation with warnings). Unit tests in`generateSchema.spec.ts`. NOTE: `by_id`is a RESERVED Convex index name — always use`by_payload_id`.
- [x] Query translation: `convex/lib/where.ts` — full operator evaluator (equals/not_equals/contains/like/not_like/in/not_in/all/exists/gt/gte/lt/lte) + sortDocs; geo operators throw; v1 strategy = bounded scan (`SCAN_LIMIT` 10k) + in-function filter

## Phase 3 — Operations (Wave 3)

- [x] Convex-side functions: collections CRUD (`convex/payload/collections.ts`), versions+drafts (`versions.ts` incl. global variants), globals (`globals.ts`), jobs atomic claim (`jobs.ts`)
- [x] Node-side adapter methods wiring to those functions (all ~30 methods real)
- [x] Versions family + queryDrafts (collections + globals)
- [x] Globals family
- [x] updateJobs atomic job claiming (single mutation)
- [x] Localization: node-side where/sort/distinct path translation via core `getLocalizedPaths` (`src/localization.ts`); storage stays verbatim locale-keyed maps (core beforeChange/afterRead handles unflatten/flatten); queryDrafts filters on wrapper view with `version.` prefix. Limitation: wheres match only the single requested/default locale (same as mongo/drizzle adapters).

## Phase 4 — Storage/KV integration polish

- [x] storage-convex: Range requests in staticHandler (206/416 via core `getRangeRequestInfo`, streamed byte slices), `generateURL` option, upload storageId round-trip + filesize validation
- [ ] kv-convex: keys() pagination, prefix handling

## Phase 5 — Tests & verification

- [x] Unit tests for schema generator + integration tests for CRUD/where/versions/drafts/delete against a live Convex backend (`src/integration.spec.ts`, skipped unless `CONVEX_URL` is set; run with `CONVEX_URL=http://127.0.0.1:3210 npx vitest run --project unit packages/db-convex`). Prereqs: push `packages/db-convex/convex/*` to the deployment AND merge generated tables for the test collections into its schema (see spec header comment).
- [ ] Integration test config (`test/` style) using convexAdapter against local/self-hosted backend
- [x] `pnpm run build:db-convex`, `build:storage-convex`, `build:kv-convex` pass
- [x] Lint clean for new packages

## Phase 6 — Docs & fork hygiene

- [x] README per package + root fork README section (setup: convex dev, deploy key env vars)
- [x] License/attribution audit (LICENSE.md intact + copied into each new package with Payload CMS copyright; `license: MIT` in each manifest; "Based on Payload CMS" attribution in every README; convex client dep is Apache-2.0; no TODO/FIXME left in committed sources)
- [x] Push branch (PR against fork main: https://github.com/Seyamalam/payload/compare/main...feat/convex-backend)
