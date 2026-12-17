# Jingo Domain-Driven Restructure — Design Doc

**Date:** 2026-12-17  
**Approach:** Domain-Driven Structure (Approach 2)  
**Size:** Project (full design)

---

## Intent & Why

Restructure the Jingo codebase from a flat `src/{app,components,hooks,lib}` layout to a **domain-driven structure** where each feature (Talk, Progress, Sessions, Settings, Docs) owns its components, hooks, and domain logic. Shared primitives and cross-cutting concerns live in `shared/`.

**Why now:** The current structure works but doesn't scale. As features grow (vocabulary review, export/import, smart practice modes), colocation by domain reduces cognitive load, import churn, and accidental coupling. The AGENTS.md "Where to change what" table already maps tasks to domains — the structure should reflect that.

---

## Goals

- **Colocation:** Components, hooks, types, and lib logic for a feature live together
- **Clear boundaries:** Talk / Progress / Sessions / Settings / Docs are independent domains
- **Shared code explicit:** `shared/ui` (HUD primitives), `shared/components` (AppShell, MDX), `shared/lib` (db, ai, http, types, format, config)
- **Zero breaking changes:** All imports update, `pnpm typecheck && pnpm build` pass, mock E2E test passes
- **Backward-compatible DB:** No schema changes — only file moves

---

## Non-Goals

- No API contract changes (routes stay same paths)
- No design system changes (globals.css unchanged)
- No new dependencies
- No feature additions — pure restructure

---

## Anti-Goals

- Don't split `lib/ai/` — it's shared across Talk (coach) and potentially other features
- Don't move `docs/` from repo root — it's rendered at `/docs` and has its own layout
- Don't over-fragment: keep `hooks/use-speech.ts` in `features/talk/hooks/` (only Talk uses it)

---

## Approaches Considered

| Approach                             | Trade-off                                                                                 | Decision   |
| ------------------------------------ | ----------------------------------------------------------------------------------------- | ---------- |
| **1. Light Reorg**                   | Minimal moves, but stays flat; doesn't solve scaling                                      | Rejected   |
| **2. Domain-Driven**                 | Clear feature ownership, matches AGENTS.md domains, scales                                | **Chosen** |
| **3. Vertical Slice + Route Groups** | Maximum colocation, but Next.js 16 route groups add complexity; overkill for current size | Rejected   |

---

## New Structure

```
src/
├── app/
│   ├── (talk)/                    # Route group: Talk flow
│   │   ├── page.tsx               # TalkScreen (was src/app/page.tsx)
│   │   └── api/                   # Talk-specific API routes
│   │       ├── chat/
│   │       │   ├── hint/route.ts  # (was src/app/api/chat/hint/route.ts)
│   │       │   └── turn/route.ts  # (was src/app/api/chat/turn/route.ts)
│   │       └── sessions/route.ts  # (was src/app/api/sessions/route.ts)
│   ├── (dashboard)/               # Route group: Progress, Settings, Sessions
│   │   ├── progress/page.tsx      # (was src/app/progress/page.tsx)
│   │   ├── sessions/
│   │   │   ├── [id]/page.tsx      # (was src/app/sessions/[id]/page.tsx)
│   │   │   └── page.tsx           # (new: sessions list, optional)
│   │   └── settings/page.tsx      # (was src/app/settings/page.tsx)
│   ├── docs/                      # Keep as-is (separate layout)
│   │   ├── [...slug]/page.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx
│   ├── api/                       # Shared/cross-cutting API routes
│   │   ├── ai/test/route.ts       # (was src/app/api/ai/test/route.ts)
│   │   ├── export/route.ts        # (was src/app/api/export/route.ts)
│   │   ├── progress/route.ts      # (was src/app/api/progress/route.ts)
│   │   └── sessions/
│   │       ├── [id]/route.ts      # (was src/app/api/sessions/[id]/route.ts)
│   │       └── [id]/end/route.ts  # (was src/app/api/sessions/[id]/end/route.ts)
│   ├── globals.css                # Unchanged
│   ├── layout.tsx                 # Unchanged (imports from shared/components)
│   └── not-found.tsx              # Unchanged
├── features/
│   ├── talk/
│   │   ├── components/
│   │   │   ├── talk-screen.tsx           # (was src/components/talk-screen.tsx)
│   │   │   ├── message-bubble.tsx        # (was src/components/message-bubble.tsx)
│   │   │   └── voice-selector.tsx        # (was src/components/voice-selector.tsx)
│   │   ├── hooks/
│   │   │   └── use-speech.ts             # (was src/hooks/use-speech.ts)
│   │   ├── lib/
│   │   │   ├── turn.ts                   # New: extracted from chat/turn route
│   │   │   └── hint.ts                   # New: extracted from chat/hint route
│   │   └── types.ts                      # Talk-specific types (subset of shared types)
│   ├── progress/
│   │   ├── components/
│   │   │   ├── progress-screen.tsx       # (was src/components/progress-screen.tsx)
│   │   │   └── skill-bar.tsx             # (was src/components/skill-bar.tsx)
│   │   ├── lib/
│   │   │   └── progress.ts               # (was src/lib/progress.ts)
│   │   └── types.ts                      # Progress-specific types
│   ├── sessions/
│   │   ├── components/
│   │   │   ├── session-detail-screen.tsx # (was src/components/session-detail-screen.tsx)
│   │   │   └── session-review.tsx        # (was src/components/session-review.tsx)
│   │   └── lib/
│   │       └── session.ts                # New: session helpers
│   ├── settings/
│   │   ├── components/
│   │   │   └── settings-screen.tsx       # (was src/components/settings-screen.tsx)
│   │   └── lib/
│   │       └── settings.ts               # New: settings helpers
│   └── docs/                             # Docs feature (renders at /docs)
│       ├── components/
│       │   ├── docs-layout.tsx           # (was src/components/docs-layout.tsx)
│       │   ├── mdx-components.tsx        # (was src/components/mdx-components.tsx)
│       │   └── mdx-copy-button.tsx       # (was src/components/mdx-copy-button.tsx)
│       ├── lib/
│       │   ├── docs.ts                   # (was src/lib/docs.ts)
│       │   ├── docs-server.ts            # (was src/lib/docs-server.ts)
│       │   └── doc-types.ts              # (was src/lib/doc-types.ts)
│       └── types.ts
├── shared/
│   ├── ui/                               # HUD primitives (design system)
│   │   ├── hud.tsx                       # (was src/components/hud.tsx)
│   │   ├── arc-reactor.tsx               # (extracted from hud.tsx)
│   │   ├── radial-gauge.tsx              # (extracted from hud.tsx)
│   │   └── index.ts                      # Barrel export
│   ├── components/                       # App-shell level components
│   │   ├── app-shell.tsx                 # (was src/components/app-shell.tsx)
│   │   └── index.ts
│   ├── hooks/
│   │   └── index.ts                      # (empty, reserved)
│   ├── lib/
│   │   ├── ai/                           # AI layer (shared, cross-cutting)
│   │   │   ├── coach.ts                  # (was src/lib/ai/coach.ts)
│   │   │   ├── presets.ts                # (was src/lib/ai/presets.ts)
│   │   │   ├── prompts.ts                # (was src/lib/ai/prompts.ts)
│   │   │   ├── providers.ts              # (was src/lib/ai/providers.ts)
│   │   │   └── schemas.ts                # (was src/lib/ai/schemas.ts)
│   │   ├── db.ts                         # (was src/lib/db.ts)
│   │   ├── types.ts                      # (was src/lib/types.ts) — domain types
│   │   ├── format.ts                     # (was src/lib/format.ts)
│   │   ├── http.ts                       # (was src/lib/http.ts)
│   │   ├── api-client.ts                 # (was src/lib/api-client.ts)
│   │   ├── client-config.ts              # (was src/lib/client-config.ts)
│   │   ├── server-config.ts              # (was src/lib/server-config.ts)
│   │   └── index.ts                      # Barrel export
│   └── config/                           # Config utilities
│       ├── client-config.ts              # (duplicate for clarity, or re-export)
│       └── server-config.ts
```

---

## Migration Mapping (Current → New)

| Current                                    | New                                                          | Notes                          |
| ------------------------------------------ | ------------------------------------------------------------ | ------------------------------ |
| `src/app/page.tsx`                         | `src/app/(talk)/page.tsx`                                    | Route group                    |
| `src/app/progress/page.tsx`                | `src/app/(dashboard)/progress/page.tsx`                      | Route group                    |
| `src/app/sessions/[id]/page.tsx`           | `src/app/(dashboard)/sessions/[id]/page.tsx`                 | Route group                    |
| `src/app/settings/page.tsx`                | `src/app/(dashboard)/settings/page.tsx`                      | Route group                    |
| `src/app/api/chat/turn/route.ts`           | `src/app/(talk)/api/chat/turn/route.ts`                      | Route group                    |
| `src/app/api/chat/hint/route.ts`           | `src/app/(talk)/api/chat/hint/route.ts`                      | Route group                    |
| `src/app/api/sessions/route.ts`            | `src/app/(talk)/api/sessions/route.ts`                       | Route group                    |
| `src/app/api/sessions/[id]/route.ts`       | `src/app/api/sessions/[id]/route.ts`                         | Shared (used by detail)        |
| `src/app/api/sessions/[id]/end/route.ts`   | `src/app/api/sessions/[id]/end/route.ts`                     | Shared                         |
| `src/app/api/ai/test/route.ts`             | `src/app/api/ai/test/route.ts`                               | Shared                         |
| `src/app/api/export/route.ts`              | `src/app/api/export/route.ts`                                | Shared                         |
| `src/app/api/progress/route.ts`            | `src/app/api/progress/route.ts`                              | Shared                         |
| `src/components/talk-screen.tsx`           | `src/features/talk/components/talk-screen.tsx`               |                                |
| `src/components/message-bubble.tsx`        | `src/features/talk/components/message-bubble.tsx`            |                                |
| `src/components/voice-selector.tsx`        | `src/features/talk/components/voice-selector.tsx`            |                                |
| `src/components/progress-screen.tsx`       | `src/features/progress/components/progress-screen.tsx`       |                                |
| `src/components/skill-bar.tsx`             | `src/features/progress/components/skill-bar.tsx`             |                                |
| `src/components/session-detail-screen.tsx` | `src/features/sessions/components/session-detail-screen.tsx` |                                |
| `src/components/session-review.tsx`        | `src/features/sessions/components/session-review.tsx`        |                                |
| `src/components/settings-screen.tsx`       | `src/features/settings/components/settings-screen.tsx`       |                                |
| `src/components/hud.tsx`                   | `src/shared/ui/hud.tsx` + split primitives                   |                                |
| `src/components/app-shell.tsx`             | `src/shared/components/app-shell.tsx`                        |                                |
| `src/components/docs-layout.tsx`           | `src/features/docs/components/docs-layout.tsx`               |                                |
| `src/components/mdx-components.tsx`        | `src/features/docs/components/mdx-components.tsx`            |                                |
| `src/components/mdx-copy-button.tsx`       | `src/features/docs/components/mdx-copy-button.tsx`           |                                |
| `src/hooks/use-speech.ts`                  | `src/features/talk/hooks/use-speech.ts`                      |                                |
| `src/lib/progress.ts`                      | `src/features/progress/lib/progress.ts`                      |                                |
| `src/lib/docs.ts`                          | `src/features/docs/lib/docs.ts`                              |                                |
| `src/lib/docs-server.ts`                   | `src/features/docs/lib/docs-server.ts`                       |                                |
| `src/lib/doc-types.ts`                     | `src/features/docs/lib/doc-types.ts`                         |                                |
| `src/lib/ai/*`                             | `src/shared/lib/ai/*`                                        | Unchanged location, new parent |
| `src/lib/db.ts`                            | `src/shared/lib/db.ts`                                       |                                |
| `src/lib/types.ts`                         | `src/shared/lib/types.ts`                                    |                                |
| `src/lib/format.ts`                        | `src/shared/lib/format.ts`                                   |                                |
| `src/lib/http.ts`                          | `src/shared/lib/http.ts`                                     |                                |
| `src/lib/api-client.ts`                    | `src/shared/lib/api-client.ts`                               |                                |
| `src/lib/client-config.ts`                 | `src/shared/lib/client-config.ts`                            |                                |
| `src/lib/server-config.ts`                 | `src/shared/lib/server-config.ts`                            |                                |

---

## Migration Plan (Staged Commits)

### Stage 1: Create directory scaffolding + barrel exports

- Create all new directories
- Add `index.ts` barrel files for `shared/ui`, `shared/components`, `shared/lib`, `features/*/components`, `features/*/lib`

### Stage 2: Move shared/lib (lowest dependency)

- `src/lib/ai/*` → `src/shared/lib/ai/`
- `src/lib/db.ts`, `types.ts`, `format.ts`, `http.ts`, `api-client.ts`, `client-config.ts`, `server-config.ts` → `src/shared/lib/`
- Update all imports in **all** files (global search-replace)

### Stage 3: Move shared/ui + shared/components

- `src/components/hud.tsx` → `src/shared/ui/hud.tsx` (split ArcReactor, RadialGauge)
- `src/components/app-shell.tsx` → `src/shared/components/app-shell.tsx`
- Update imports

### Stage 4: Move features/talk (most complex)

- Components, hooks, types
- API routes under `app/(talk)/api/`
- Extract turn/hint logic to `features/talk/lib/`
- Update imports

### Stage 5: Move features/progress

- Components, lib/progress.ts, types
- Page under `app/(dashboard)/progress/`
- API route stays in `app/api/progress/` (shared)

### Stage 6: Move features/sessions

- Components, lib
- Detail page under `app/(dashboard)/sessions/[id]/`
- API routes: `[id]/route.ts` and `[id]/end/route.ts` stay in `app/api/sessions/` (shared)

### Stage 7: Move features/settings

- Components, lib
- Page under `app/(dashboard)/settings/`
- API route `app/api/ai/test/` stays shared

### Stage 8: Move features/docs

- Components, lib
- Pages stay in `app/docs/` (unchanged)

### Stage 9: Verify & Cleanup

- `pnpm typecheck`
- `pnpm build`
- Run mock E2E test per `docs/development/testing.md`
- Remove empty old directories

---

## Verification Checklist

- [ ] `pnpm typecheck` passes
- [ ] `pnpm build` passes
- [ ] Mock provider E2E: test connection → start each mode → turn with correction/word → hint → end/review → progress → detail → export
- [ ] Browser console clean
- [ ] No test data in repo
- [ ] All imports resolve (no `@/` paths broken)

---

## Risks & Mitigations

| Risk                                             | Mitigation                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------------- |
| Import path errors                               | Use TypeScript strict mode + `pnpm typecheck` after each stage               |
| Route group `(talk)` / `(dashboard)` not working | Test dev server after Stage 4; Next.js 16 supports route groups              |
| Circular dependencies                            | `shared/lib` has no deps on `features/*`; features only import from `shared` |
| API route path changes                           | Routes keep same URL paths — only filesystem location changes                |

---

## Approval

This design doc is approved. Next step: invoke `superpowers:writing-plans` to create the implementation plan, then execute via Workflow.
