# AGENTS.md — Convex Fork Workstream

Instructions for any agent (subagent or human) working on this fork. Read `docs/convex-fork/MEMORY.md` first — it contains the full architectural map, contracts, and decisions. Then `TODO.md` for what's next and `CHECKLIST.md` before you commit.

## Ground rules

1. **Scope**: only touch `packages/db-convex`, `packages/storage-convex`, `packages/kv-convex`, `docs/convex-fork/*`, and test configs explicitly added for Convex. Do NOT modify `packages/payload` core, existing adapters, or CI unless a TODO item says so.
2. **Templates to imitate** (read them before writing code):
   - db scaffold/types/factory: `packages/db-postgres/src/index.ts`, `packages/db-mongodb/src/index.ts`
   - storage: `packages/storage-r2/src/*`
   - kv: `packages/kv-redis/src/index.ts`
3. **Coding conventions** are in root `CLAUDE.md` — binding. Highlights: object params, types over interfaces, `import type`, no comments unless warranted, explicit named exports.
4. **Commits**: Conventional Commits, scope = package name (`feat(db-convex): ...`). Commit after every completed deliverable. Never commit secrets.
5. **Verification**: run the relevant CHECKLIST.md section before committing. Build with `pnpm run build:<pkg>` from repo root.
6. **Coordination**: when you finish an item, update TODO.md status and append one line to MEMORY.md "Session log". Do not reorder others' items.
7. **Uncertainty**: if a contract detail is unclear, read the source of truth in `packages/payload/src/database/types.ts` / `plugin-cloud-storage/src/types.ts` — do not guess from memory.

## Parallel work protocol

Waves are defined in TODO.md. Within a wave, agents own disjoint packages/directories — never edit another agent's files. Cross-wave dependencies go through committed code on `feat/convex-backend` (pull latest before starting a new wave).
