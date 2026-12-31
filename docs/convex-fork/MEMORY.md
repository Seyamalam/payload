# Convex Fork — Project Memory

Single source of truth for all agents working on replacing Postgres/R2/Redis with Convex in this Payload CMS fork. **Read this file before doing any work.**

## Goal

Fork Payload CMS (MIT) so it runs entirely on Convex (convex.dev): database, file storage, and KV. Keep upstream MIT license intact (retain `LICENSE.md`, attribution, no stripped headers).

## Repo facts

- Monorepo: pnpm workspaces + Turbo. Packages in `packages/*`. Source in `src/`, build output `dist/`.
- Version line: `4.0.0-canary.14`. Node >= 24, pnpm 11.
- Build a package: `pnpm run build:<dir_name>` (e.g. `pnpm run build:db-convex`).
- Lint: `pnpm run lint` (scoped linting per package also possible via turbo filters).
- Working branch: `feat/convex-backend` (fork remote: Seyamalam/payload).

## License constraints

- Payload is MIT (`LICENSE.md`, © Payload CMS, LLC). Forking/modifying permitted; MUST retain copyright notice + license text in copies/substantial portions.
- `convex` npm client: Apache-2.0 — clean dependency.
- Self-hosted `convex-backend`: FSL-1.1-Apache-2.0 (converts to Apache-2.0 after 2 yrs; only restriction is competing with Convex Cloud). Hosted Convex Cloud = no issue.

## Core architecture findings (verified in this repo)

### Database adapter contract

- `BaseDatabaseAdapter` interface: `packages/payload/src/database/types.ts:17-166`; method signatures lines 168-750.
- Public augmentation point: `export interface DatabaseAdapter extends BaseDatabaseAdapter {}` at `packages/payload/src/index.ts:1405`.
- Factory result type: `{ name?, allowIDOnCreate?, defaultIDType, init({ payload }) => adapterObject }` — `DatabaseAdapterResult` at `packages/payload/src/database/types.ts:711-721`.
- Default-filler helper: `createDatabaseAdapter` from `payload` (`packages/payload/src/database/createDatabaseAdapter.ts:23-59`) — fills migration runners if omitted.
- Lifecycle: `payload.config.db.init({ payload })` at `packages/payload/src/index.ts:987`, then optional `db.init()` (992) and `db.connect()` (996); hot-reload re-runs both; teardown calls `db.destroy()`.
- Required methods (~40): create, findOne, find, updateOne, updateMany, upsert, deleteOne, deleteMany, findDistinct, count; globals family (createGlobal/findGlobal/updateGlobal); versions family (createVersion/findVersions/countVersions/updateVersion/deleteVersions + global equivalents); queryDrafts; updateJobs (v4 REQUIRED, must atomically claim jobs); transactions beginTransaction/commitTransaction/rollbackTransaction (+ `sessions` map); migrations (defaulted by createDatabaseAdapter if createMigration provided); identity fields `name`, `packageName`, `defaultIDType`, `migrationDir`.
- **Core never touches drizzle** — zero `drizzle-orm` imports in `packages/payload/src`. Adapter-agnostic.
- `beginTransaction` may return `null` → core degrades gracefully (per-op atomicity only). See `docs/database/transactions.mdx`.
- ID plumbing: `defaultIDType: 'number' | 'text'` flows into generated types/admin/validation. Convex → `'text'`.
- Versions model: parallel store keyed by `parent`: `{ id, parent, version: <full snapshot>, autosave, createdAt, updatedAt, latest, publishedLocale, snapshot }` (`packages/payload/src/versions/types.ts:127`). Draft reads = `queryDrafts` filtering `latest === true`.
- Migration tracking uses built-in hidden `payload-migrations` collection (created in `config/sanitize.ts`) — works over any adapter automatically.
- Template for a standalone adapter: `packages/db-mongodb` (10,390 LOC, shares nothing with drizzle). Thin-driver examples: `db-vercel-postgres` (556 LOC), `db-d1-sqlite` (615 LOC).

### Storage adapter contract

- Core registration: `StorageAdapter { collections: string[], init(config), name }` — `packages/payload/src/config/types.ts:196-203`. Registered via top-level `storage: [convexStorage({...})]`.
- Real adapter contract: `GeneratedAdapter { handleDelete, handleUpload, name, staticHandler, fields?, generateURL?, onInit?, uploadInstructions? }` — `packages/plugin-cloud-storage/src/types.ts:63-89`. Factory per collection: `({ collection, prefix }) => GeneratedAdapter`.
- Wire-up template: `packages/storage-r2` (~715 LOC total; zero SDK deps; defines minimal bucket interface locally). Delegates to `cloudStoragePlugin` from `@payloadcms/plugin-cloud-storage`.
- Upload flow: plugin's afterChange hook calls `adapter.handleUpload({ collection, data, file, req })` per file (main + sizes); returned partial merged into doc. Delete flow: afterDelete hook → `handleDelete` per filename. Read flow: without `generateURL`, URLs stay local and bytes proxy through `staticHandler` (preserves access control) — R2 does exactly this.

### KV adapter contract

- `KVAdapter { clear, delete(key), get<T>(key), has(key), keys(), set(key, value) }` — `packages/payload/src/kv/index.ts:6-47`.
- Factory result: `{ init({ payload }): KVAdapter, kvCollection? }` — goes in config as `kv:`. Template: `packages/kv-redis/src/index.ts` (79 LOC over ioredis).

### Convex platform constraints (verified Aug 2026, docs.convex.dev)

- Document size limit **1 MiB**; 1024 fields; nesting depth 16; 8192 array elements.
- Indexes: 32/table, 16 fields/index; no ad-hoc predicates — pre-declared indexes + `.filter()` fallback (scans ≤32k docs/txn, ≤16 MiB read/txn).
- Text search: max 4 search indexes/table, 16 filter fields, results ≤1024/query.
- Mutations are ACID transactions (single-mutation atomicity). Queries/mutations 1s user-code budget; actions 10 min.
- Function return value ≤16 MiB. Documents written/txn ≤16,000.
- IDs are opaque strings → `defaultIDType: 'text'`.

### Chosen adapter architecture (DECISION)

The adapter ships its own Convex functions under `packages/db-convex/convex/` (schema.ts + payload/\* modules). User apps include these functions in their Convex deployment (documented setup step). The Node-side adapter talks to Convex via `ConvexHttpClient` using **string function references** (`client.mutation("payload/collections:create", args)`) — avoids generated-api coupling.

- Each CRUD op = ONE Convex mutation = one ACID transaction (solves job-claim atomicity for free).
- v1 trade-off (accepted): multi-db-call request sequences (doc + version) are separate transactions; `beginTransaction` returns `null`.
- Files: upload via `ctx.storage.generateUploadUrl()` flow (server POSTs bytes directly to Convex upload URL, then mutation records metadata doc in `payload_files` table). Reads proxied through `staticHandler` fetching blob URL.
- Schema generation: generator converts Payload config → Convex table definitions + index declarations (mirrors how @payloadcms/drizzle builds tables from flattened fields). Large/nested content strategy: store full doc JSON in a `data` field; promote indexed scalar columns for common query paths; fall back to `.filter()`.

## Conventions (from CLAUDE.md — binding)

- Object params everywhere: `fn({ name }: { name: string })`.
- Prefer types over interfaces (except extending external types). Prefer functions over classes.
- `import type` for types, separate statements even from same module.
- Booleans prefixed is/has/can/should. No comments unless complex logic warrants.
- Logger: `payload.logger.error({ msg, err })` object form only.
- No barrel exports (`export *`) — explicit named exports only.
- Conventional Commits; PR title `<type>(<scope>): <title>` lowercase start. Scope for our packages: `db-convex`, `storage-convex`, `kv-convex`.

## Session log

- 2026-08-21: Analysis complete; branch `feat/convex-backend` created; coordination docs written; Wave 1 (db-convex scaffold, storage-convex, kv-convex) dispatched.
- 2026-08-21: Wave 1 complete. db-convex scaffold (lifecycle wired, ops stubbed), storage-convex (upload via generateUploadUrl flow, access-control-preserving staticHandler), kv-convex (all six methods) — all build+lint green. NOTE: subagent infra returned empty results repeatedly; work completed directly by orchestrator.
- 2026-08-21: Verified against convex@1.44.0 typings: ConvexHttpClient has NO setAdminAuth (only setAuth JWT); constructor requires address string; codegen-free function builders available from 'convex/server' (queryGeneric/mutationGeneric/defineSchema). String function references cast via `as unknown as FunctionReference<'query'|'mutation'>`.
- 2026-08-21: Wave 2+3 complete. Convex backend modules: collections CRUD, versions family (+global variants), queryDrafts, globals, jobs — all in `packages/db-convex/convex/`. Data model: wrapper docs `{ id, createdAt, updatedAt, data }` with `by_id` index; views merge data+metadata for where/sort. Node side: all adapter methods wired via string refs (`src/refs.ts` helpers). Generic op types require generic impl signatures matching constraints/defaults EXACTLY (e.g. `<T = JsonObject>`, FindGlobal needs `<T extends Record<string, unknown> = any>` and returns Promise<T>). Build+lint green, pushed.
- NEXT SESSION: (1) schema generator emitting per-collection tables from Payload config, (2) integration test against real/self-hosted Convex backend, (3) localization semantics, (4) storage multipart + range requests, (5) convex/ folder has tsconfig.convex.json for standalone typechecking (`pnpm exec tsc -p tsconfig.convex.json` inside packages/db-convex).
- 2026-08-21: Schema generator done (`src/generateSchema.ts`: `buildConvexTableDefinitions` IR + `renderConvexSchemaSource` codegen + `generateConvexSchema`; promotes top-level non-localized scalar fields as optional indexed columns; deterministic alphabetical 32-index truncation with warnings; slug/field-name sanitization shared with runtime naming).
- 2026-08-21: Live-backend integration tests done (`packages/db-convex/src/integration.spec.ts`, vitest `unit` project, `describe.skipIf(!CONVEX_URL)`). Local setup that works: temp app dir + `npx convex dev --once --configure new --project <name> --dev-deployment local`, copy `packages/db-convex/convex/*` into its convex/, MERGE generated tables into its schema.ts (a blind `cp -R` of the package's convex/ CLOBBERS the merged schema — restore it after copying), keep one `npx convex dev` watcher running (backend dies with it). Convex gotchas found: (1) `by_id` is a RESERVED index name → use `by_payload_id`; (2) `pagination:false` queries MUST still honor `page` offset — core's enforceMaxVersions asks page=maxPerDoc+1 expecting empty, and a page-clamping implementation deletes freshly created versions immediately (this silently nuked every version on create/update); (3) version docs returned by findVersions must be wrapped `{...,version: snapshot}` while queryDrafts returns flattened doc views; (4) deleteVersions for globals targets shared payload_global_versions scoped by parent.
- NEXT: (1) localization semantics (locale/fallbackLocale resolution in convex functions; data currently stored verbatim), (2) storage-convex multipart/large-file + range requests, (3) kv-convex keys() pagination/prefix, (4) README per package.
- 2026-08-21: Localization done (`src/localization.ts` + spec). KEY FINDING: in this canary, core already unflattens localized fields into `{field: {locale: value}}` maps before db writes and flattens+applies fallbackLocale on afterRead — so the adapter stores/returns verbatim (like db-mongodb); the adapter's job is translating where/sort/distinct paths to storage shape via core's exported `getLocalizedPaths` (handles groups/tabs nesting, explicit locale segments, version.\* prefixes). queryDrafts now filters on wrapper view (core prefixes draft wheres with `version.`). Limitation: wheres match only requested/default locale. 27/27 tests green vs live backend (watcher drifted to port 3212 at one point — always read CONVEX_URL from the temp app's .env.local).
- 2026-08-21: storage-convex Range support done: staticHandler serves 206/416 via core's `getRangeRequestInfo` ('payload/internal'), streaming byte slices with a ReadableStream wrapper instead of buffering; `generateURL` option added following storage-r2 contract; uploads validate storageId round-trip + filesize. 18/18 unit tests. Remaining TODOs: kv-convex keys() pagination/prefix, per-package READMEs, license audit, PR against fork main.
- 2026-08-22: kv-convex polish done: backend keys() pages the by_key index (1k pages, 100k cap) instead of one 10k take; clear() bounded batches; prefix stripping via startsWith+slice. READMEs rewritten for current state (all three packages) + root README "Convex backend fork" section added. License audit clean (upstream MIT LICENSE.md in every package, attribution in READMEs, no stray TODO/FIXME). ALL PHASES COMPLETE — branch pushed; open PR against fork main when ready.
