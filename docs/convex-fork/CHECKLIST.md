# Convex Fork — Verification Checklist

Run before committing any deliverable. Every box must be checkable.

## Every package
- [ ] `pnpm install` succeeds after adding the package (workspace picked up)
- [ ] Package builds: `pnpm run build:<name>` from repo root
- [ ] `pnpm run lint` clean for the package's files
- [ ] No barrel exports (`export *`) — explicit named exports only
- [ ] No TODO/FIXME left in committed code without a tracking item in TODO.md
- [ ] License header/file situation unchanged — upstream MIT LICENSE.md untouched

## db-convex scaffold
- [ ] `convexAdapter(args)` returns `{ name, defaultIDType: 'text', init }` shape accepted by `createDatabaseAdapter`
- [ ] Module augmentation compiles: `declare module 'payload' { interface DatabaseAdapter extends ConvexAdapter {} }`
- [ ] All required `BaseDatabaseAdapter` methods present (stub throwing NotSupported is OK in scaffold; missing method = fail)
- [ ] `connect.ts` creates ConvexHttpClient from `args.deployUrl` / env fallback; no top-level await; no secrets logged
- [ ] convex/ folder has valid schema.ts placeholder + function modules export shape consistent with string-reference calling convention (`"payload/<module>:<fn>"`)

## storage-convex
- [ ] Implements full `GeneratedAdapter`: handleUpload, handleDelete, staticHandler, name
- [ ] Registered via `storage: [convexStorage({ collections: {...} })]`; sets disableLocalStorage per collection like r2 does
- [ ] Upload uses generateUploadUrl flow (bytes never base64'd through a mutation arg)
- [ ] staticHandler preserves Payload access control (no public URL by default)

## kv-convex
- [ ] Implements all six KVAdapter methods
- [ ] Values JSON-serializable round-trip; key prefix isolation

## Query translation & schema generator (Wave 2)
- [ ] Pure functions, unit-testable, no I/O
- [ ] Operator coverage matrix documented: which Payload operators map to index ranges vs .filter() vs unsupported
- [ ] Generated schema respects 32-index/table and 16-field/index limits with deterministic truncation strategy + warning

## Git hygiene
- [ ] Conventional Commits (`feat(db-convex): ...`)
- [ ] Frequent small commits — one logical deliverable per commit
- [ ] No secrets/keys in code or commits (env var names only)
