# Domain-Driven Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure Jingo from flat `src/{app,components,hooks,lib}` to domain-driven `src/{app,features,shared}` with feature colocation, preserving all API contracts and passing typecheck/build.

**Architecture:** 9 staged migrations moving files from current locations to new domain-based structure. Each stage creates directories, moves files via `git mv`, updates imports globally, runs `pnpm typecheck && pnpm build`, and commits. Shared code (`lib/ai`, `db`, `types`, `format`, `http`, `config`) moves first since features depend on it.

**Tech Stack:** Next.js 16.5 App Router, React 19, TypeScript 5.9, Tailwind CSS 4, Zod 4, `node:sqlite`, pnpm, Biome

**Spec:** `docs/superpowers/specs/2026-12-17-domain-driven-restructure-design.md`

---

## Global Constraints

- **No API contract changes** — route paths stay identical; only filesystem locations change
- **No design system changes** — `globals.css` untouched
- **No new dependencies** — current `package.json` only
- **Backward-compatible DB** — no schema changes, only file moves
- **BYOK key safety** — AI config in `localStorage` only, never in DB/logs (preserve existing behavior)
- **Deterministic progress** — `progress.ts` computes from stored data (preserve logic)
- **Language policy** — English UI, Telugu only in chat word meanings
- **Zero-key providers** — Ollama/custom with empty key must work (`requiresKey: false`)
- **Path alias** — `@/*` → `src/*` must resolve after moves
- **Route groups** — `(talk)` and `(dashboard)` are Next.js 16 route groups (parentheses = no URL segment)

---

## Review Focus

| Input / Condition                                 | Expected Behavior                                                                                  |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Import path `@/lib/ai/providers` after move       | Resolves to `src/shared/lib/ai/providers.ts`                                                       |
| Import path `@/components/talk-screen` after move | Resolves to `src/features/talk/components/talk-screen.tsx`                                         |
| Route `POST /api/chat/turn` after move            | Still works, handler at `src/app/(talk)/api/chat/turn/route.ts`                                    |
| Route group `(talk)`                              | No `/talk` prefix in URL; `page.tsx` at `/`                                                        |
| Route group `(dashboard)`                         | No `/dashboard` prefix; `progress/page.tsx` at `/progress`                                         |
| `pnpm typecheck` after each stage                 | Passes with zero errors                                                                            |
| `pnpm build` after each stage                     | Passes with zero errors                                                                            |
| Mock E2E test after final stage                   | All flows work: test connection → start each mode → turn → hint → end → progress → detail → export |

---

## File Map (Current → New)

See spec for full mapping. Key moves:

| Current                                                                                          | New                                                    | Stage |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------ | ----- |
| `src/lib/ai/*`                                                                                   | `src/shared/lib/ai/*`                                  | 2     |
| `src/lib/db.ts, types.ts, format.ts, http.ts, api-client.ts, client-config.ts, server-config.ts` | `src/shared/lib/*`                                     | 2     |
| `src/components/hud.tsx`                                                                         | `src/shared/ui/hud.tsx` (+ split)                      | 3     |
| `src/components/app-shell.tsx`                                                                   | `src/shared/components/app-shell.tsx`                  | 3     |
| `src/components/talk-screen.tsx, message-bubble.tsx, voice-selector.tsx`                         | `src/features/talk/components/*`                       | 4     |
| `src/hooks/use-speech.ts`                                                                        | `src/features/talk/hooks/use-speech.ts`                | 4     |
| `src/app/api/chat/turn/route.ts`                                                                 | `src/app/(talk)/api/chat/turn/route.ts`                | 4     |
| `src/app/api/chat/hint/route.ts`                                                                 | `src/app/(talk)/api/chat/hint/route.ts`                | 4     |
| `src/app/api/sessions/route.ts`                                                                  | `src/app/(talk)/api/sessions/route.ts`                 | 4     |
| `src/lib/progress.ts`                                                                            | `src/features/progress/lib/progress.ts`                | 5     |
| `src/components/progress-screen.tsx, skill-bar.tsx`                                              | `src/features/progress/components/*`                   | 5     |
| `src/app/progress/page.tsx`                                                                      | `src/app/(dashboard)/progress/page.tsx`                | 5     |
| `src/components/session-detail-screen.tsx, session-review.tsx`                                   | `src/features/sessions/components/*`                   | 6     |
| `src/app/sessions/[id]/page.tsx`                                                                 | `src/app/(dashboard)/sessions/[id]/page.tsx`           | 6     |
| `src/components/settings-screen.tsx`                                                             | `src/features/settings/components/settings-screen.tsx` | 7     |
| `src/app/settings/page.tsx`                                                                      | `src/app/(dashboard)/settings/page.tsx`                | 7     |
| `src/components/docs-layout.tsx, mdx-components.tsx, mdx-copy-button.tsx`                        | `src/features/docs/components/*`                       | 8     |
| `src/lib/docs.ts, docs-server.ts, doc-types.ts`                                                  | `src/features/docs/lib/*`                              | 8     |

---

## Task Breakdown

### Task 1: Create Directory Scaffolding + Barrel Exports

**Files:**

- Create: `src/shared/ui/index.ts`
- Create: `src/shared/components/index.ts`
- Create: `src/shared/lib/index.ts`
- Create: `src/shared/lib/ai/index.ts`
- Create: `src/shared/hooks/index.ts`
- Create: `src/shared/config/index.ts`
- Create: `src/features/talk/components/index.ts`
- Create: `src/features/talk/hooks/index.ts`
- Create: `src/features/talk/lib/index.ts`
- Create: `src/features/progress/components/index.ts`
- Create: `src/features/progress/lib/index.ts`
- Create: `src/features/sessions/components/index.ts`
- Create: `src/features/sessions/lib/index.ts`
- Create: `src/features/settings/components/index.ts`
- Create: `src/features/settings/lib/index.ts`
- Create: `src/features/docs/components/index.ts`
- Create: `src/features/docs/lib/index.ts`
- Create: `src/app/(talk)/api/chat/hint/route.ts` (placeholder)
- Create: `src/app/(talk)/api/chat/turn/route.ts` (placeholder)
- Create: `src/app/(talk)/api/sessions/route.ts` (placeholder)
- Create: `src/app/(dashboard)/progress/page.tsx` (placeholder)
- Create: `src/app/(dashboard)/sessions/[id]/page.tsx` (placeholder)
- Create: `src/app/(dashboard)/settings/page.tsx` (placeholder)

**Interfaces:**

- Consumes: None (first task)
- Produces: Directory structure + empty barrel exports for all subsequent tasks

- [ ] **Step 1.1: Create all new directories**

```bash
mkdir -p src/shared/ui src/shared/components src/shared/lib src/shared/lib/ai src/shared/hooks src/shared/config
mkdir -p src/features/talk/components src/features/talk/hooks src/features/talk/lib
mkdir -p src/features/progress/components src/features/progress/lib
mkdir -p src/features/sessions/components src/features/sessions/lib
mkdir -p src/features/settings/components src/features/settings/lib
mkdir -p src/features/docs/components src/features/docs/lib
mkdir -p src/app/\(talk\)/api/chat/hint src/app/\(talk\)/api/chat/turn src/app/\(talk\)/api/sessions
mkdir -p src/app/\(dashboard\)/progress src/app/\(dashboard\)/sessions/\[id\] src/app/\(dashboard\)/settings
```

- [ ] **Step 1.2: Write barrel export files**

Each `index.ts` exports from its directory. Example:

```ts
// src/shared/ui/index.ts
export { ArcReactor } from "./arc-reactor";
export { RadialGauge } from "./radial-gauge";
export { default as Hud } from "./hud";
```

```ts
// src/shared/lib/index.ts
export * from "./ai";
export * from "./db";
export * from "./types";
export * from "./format";
export * from "./http";
export * from "./api-client";
export * from "./client-config";
export * from "./server-config";
```

```ts
// src/shared/lib/ai/index.ts
export * from "./coach";
export * from "./presets";
export * from "./prompts";
export * from "./providers";
export * from "./schemas";
```

- [ ] **Step 1.3: Create placeholder route/page files** (empty exports to satisfy imports during migration)

```ts
// src/app/(talk)/api/chat/turn/route.ts
export async function POST() {
  return new Response(null, { status: 501 });
}
```

- [ ] **Step 4: Verify structure**

```bash
pnpm typecheck
```
Expected: FAIL (placeholders have no real implementation yet — this is expected)

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold domain-driven directory structure with barrel exports"
```

---

### Task 2: Move Shared Lib (`lib/ai`, `db`, `types`, `format`, `http`, `api-client`, `config`)

**Files:**

- Move: `src/lib/ai/coach.ts` → `src/shared/lib/ai/coach.ts`
- Move: `src/lib/ai/presets.ts` → `src/shared/lib/ai/presets.ts`
- Move: `src/lib/ai/prompts.ts` → `src/shared/lib/ai/prompts.ts`
- Move: `src/lib/ai/providers.ts` → `src/shared/lib/ai/providers.ts`
- Move: `src/lib/ai/schemas.ts` → `src/shared/lib/ai/schemas.ts`
- Move: `src/lib/db.ts` → `src/shared/lib/db.ts`
- Move: `src/lib/types.ts` → `src/shared/lib/types.ts`
- Move: `src/lib/format.ts` → `src/shared/lib/format.ts`
- Move: `src/lib/http.ts` → `src/shared/lib/http.ts`
- Move: `src/lib/api-client.ts` → `src/shared/lib/api-client.ts`
- Move: `src/lib/client-config.ts` → `src/shared/lib/client-config.ts`
- Move: `src/lib/server-config.ts` → `src/shared/lib/server-config.ts`
- Modify: All files importing from `@/lib/*` → `@/shared/lib/*`

**Interfaces:**

- Consumes: Task 1 barrel exports
- Produces: `src/shared/lib/*` with updated internal imports

- [ ] **Step 2.1: Move AI lib files**

```bash
git mv src/lib/ai/coach.ts src/shared/lib/ai/coach.ts
git mv src/lib/ai/presets.ts src/shared/lib/ai/presets.ts
git mv src/lib/ai/prompts.ts src/shared/lib/ai/prompts.ts
git mv src/lib/ai/providers.ts src/shared/lib/ai/providers.ts
git mv src/lib/ai/schemas.ts src/shared/lib/ai/schemas.ts
```

- [ ] **Step 2.2: Move core lib files**

```bash
git mv src/lib/db.ts src/shared/lib/db.ts
git mv src/lib/types.ts src/shared/lib/types.ts
git mv src/lib/format.ts src/shared/lib/format.ts
git mv src/lib/http.ts src/shared/lib/http.ts
git mv src/lib/api-client.ts src/shared/lib/api-client.ts
git mv src/lib/client-config.ts src/shared/lib/client-config.ts
git mv src/lib/server-config.ts src/shared/lib/server-config.ts
```

- [ ] **Step 2.3: Update imports in moved files** (internal references)

Each moved file may import from `@/lib/...` — change to `@/shared/lib/...`. Use global search-replace:

```bash
# In all moved files:
sed -i 's|@/lib/|@/shared/lib/|g' src/shared/lib/**/*.ts
sed -i 's|@/lib/ai/|@/shared/lib/ai/|g' src/shared/lib/ai/**/*.ts
```

- [ ] **Step 2.4: Update imports in ALL other source files** (global)

```bash
# Update all TypeScript/TSX files in src/
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/lib/|from "@/shared/lib/|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/lib/ai/|from "@/shared/lib/ai/|g'
```

- [ ] **Step 2.5: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS (all shared lib moved, imports updated)

- [ ] **Step 2.6: Commit**

```bash
git add -A
git commit -m "refactor: move shared lib to src/shared/lib (ai, db, types, format, http, config)"
```

---

### Task 3: Move Shared UI + Components (`hud.tsx`, `app-shell.tsx`)

**Files:**

- Move: `src/components/hud.tsx` → `src/shared/ui/hud.tsx`
- Split: Extract `ArcReactor` and `RadialGauge` from `hud.tsx` into `src/shared/ui/arc-reactor.tsx` and `src/shared/ui/radial-gauge.tsx`
- Move: `src/components/app-shell.tsx` → `src/shared/components/app-shell.tsx`
- Modify: `src/shared/ui/index.ts` to export all three
- Modify: `src/shared/components/index.ts` to export `AppShell`
- Modify: All files importing from `@/components/hud` or `@/components/app-shell` → new paths

**Interfaces:**

- Consumes: Task 2 (shared lib available)
- Produces: `src/shared/ui/*`, `src/shared/components/*` with updated exports

- [ ] **Step 3.1: Move and split hud.tsx**

```bash
git mv src/components/hud.tsx src/shared/ui/hud.tsx
```

Create `src/shared/ui/arc-reactor.tsx` and `src/shared/ui/radial-gauge.tsx` by extracting the components from `hud.tsx`.

- [ ] **Step 3.2: Move app-shell.tsx**

```bash
git mv src/components/app-shell.tsx src/shared/components/app-shell.tsx
```

- [ ] **Step 3.3: Update barrel exports**

```ts
// src/shared/ui/index.ts
export { ArcReactor } from "./arc-reactor";
export { RadialGauge } from "./radial-gauge";
export { default as Hud } from "./hud";
```

```ts
// src/shared/components/index.ts
export { AppShell } from "./app-shell";
```

- [ ] **Step 3.4: Update imports globally**

```bash
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/hud"|from "@/shared/ui"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/app-shell"|from "@/shared/components"|g'
```

- [ ] **Step 3.5: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS

- [ ] **Step 3.6: Commit**

```bash
git add -A
git commit -m "refactor: move shared UI to src/shared/ui (hud, arc-reactor, radial-gauge) and app-shell to src/shared/components"
```

---

### Task 4: Move Talk Feature (Components, Hooks, API Routes, Lib)

**Files:**

- Move: `src/components/talk-screen.tsx` → `src/features/talk/components/talk-screen.tsx`
- Move: `src/components/message-bubble.tsx` → `src/features/talk/components/message-bubble.tsx`
- Move: `src/components/voice-selector.tsx` → `src/features/talk/components/voice-selector.tsx`
- Move: `src/hooks/use-speech.ts` → `src/features/talk/hooks/use-speech.ts`
- Move: `src/app/api/chat/turn/route.ts` → `src/app/(talk)/api/chat/turn/route.ts`
- Move: `src/app/api/chat/hint/route.ts` → `src/app/(talk)/api/chat/hint/route.ts`
- Move: `src/app/api/sessions/route.ts` → `src/app/(talk)/api/sessions/route.ts`
- Create: `src/features/talk/lib/turn.ts` (extract turn logic from route)
- Create: `src/features/talk/lib/hint.ts` (extract hint logic from route)
- Create: `src/features/talk/types.ts` (talk-specific types)
- Modify: `src/app/(talk)/page.tsx` (import TalkScreen from features)
- Modify: All imports from `@/components/talk-screen`, `@/components/message-bubble`, `@/components/voice-selector`, `@/hooks/use-speech` → new paths
- Modify: Route handlers to import from `features/talk/lib/*`

**Interfaces:**

- Consumes: Tasks 1-3 (shared lib, UI, components available)
- Produces: `src/features/talk/*`, `src/app/(talk)/*` with working Talk flow

- [ ] **Step 4.1: Move talk components**

```bash
git mv src/components/talk-screen.tsx src/features/talk/components/talk-screen.tsx
git mv src/components/message-bubble.tsx src/features/talk/components/message-bubble.tsx
git mv src/components/voice-selector.tsx src/features/talk/components/voice-selector.tsx
```

- [ ] **Step 4.2: Move use-speech hook**

```bash
git mv src/hooks/use-speech.ts src/features/talk/hooks/use-speech.ts
```

- [ ] **Step 4.3: Move API routes to route group**

```bash
git mv src/app/api/chat/turn/route.ts src/app/\(talk\)/api/chat/turn/route.ts
git mv src/app/api/chat/hint/route.ts src/app/\(talk\)/api/chat/hint/route.ts
git mv src/app/api/sessions/route.ts src/app/\(talk\)/api/sessions/route.ts
```

- [ ] **Step 4.4: Create talk lib files**

Extract turn/hint logic from route handlers into `src/features/talk/lib/turn.ts` and `src/features/talk/lib/hint.ts`. Route handlers become thin wrappers.

- [ ] **Step 4.5: Create talk types**

```ts
// src/features/talk/types.ts
export type { Message, Correction, NewWord } from "@/shared/lib/types";
// Talk-specific types if needed
```

- [ ] **Step 4.6: Update barrel exports**

```ts
// src/features/talk/components/index.ts
export { default as TalkScreen } from "./talk-screen";
export { default as MessageBubble } from "./message-bubble";
export { default as VoiceSelector } from "./voice-selector";
```

```ts
// src/features/talk/hooks/index.ts
export { useSpeechRecognition, useSpeechSynthesis } from "./use-speech";
```

```ts
// src/features/talk/lib/index.ts
export * from "./turn";
export * from "./hint";
```

- [ ] **Step 4.7: Update home page to use route group**

```bash
git mv src/app/page.tsx src/app/\(talk\)/page.tsx
```

Update `src/app/(talk)/page.tsx` to import from `@/features/talk/components`.

- [ ] **Step 4.8: Update imports globally**

```bash
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/talk-screen"|from "@/features/talk/components"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/message-bubble"|from "@/features/talk/components"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/voice-selector"|from "@/features/talk/components"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/hooks/use-speech"|from "@/features/talk/hooks"|g'
```

- [ ] **Step 4.9: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS (Talk flow works, route group `(talk)` serves `/`)

- [ ] **Step 4.10: Commit**

```bash
git add -A
git commit -m "refactor: move talk feature to src/features/talk (components, hooks, lib, API routes under (talk) route group)"
```

---

### Task 5: Move Progress Feature

**Files:**

- Move: `src/components/progress-screen.tsx` → `src/features/progress/components/progress-screen.tsx`
- Move: `src/components/skill-bar.tsx` → `src/features/progress/components/skill-bar.tsx`
- Move: `src/lib/progress.ts` → `src/features/progress/lib/progress.ts`
- Move: `src/app/progress/page.tsx` → `src/app/(dashboard)/progress/page.tsx`
- Create: `src/features/progress/types.ts`
- Modify: `src/app/(dashboard)/progress/page.tsx` to import from features
- Modify: `src/app/api/progress/route.ts` imports (stays in shared API, imports from features)

**Interfaces:**

- Consumes: Tasks 1-3
- Produces: `src/features/progress/*`, `src/app/(dashboard)/progress/*`

- [ ] **Step 5.1: Move progress components**

```bash
git mv src/components/progress-screen.tsx src/features/progress/components/progress-screen.tsx
git mv src/components/skill-bar.tsx src/features/progress/components/skill-bar.tsx
```

- [ ] **Step 5.2: Move progress lib**

```bash
git mv src/lib/progress.ts src/features/progress/lib/progress.ts
```

- [ ] **Step 5.3: Move progress page to route group**

```bash
git mv src/app/progress/page.tsx src/app/\(dashboard\)/progress/page.tsx
```

- [ ] **Step 5.4: Create types and barrel exports**

```ts
// src/features/progress/types.ts
export type { ProgressData, ActivityDay, SkillScores } from "@/shared/lib/types";
```

```ts
// src/features/progress/components/index.ts
export { default as ProgressScreen } from "./progress-screen";
export { default as SkillBar } from "./skill-bar";
```

```ts
// src/features/progress/lib/index.ts
export * from "./progress";
```

- [ ] **Step 5.5: Update imports**

```bash
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/progress-screen"|from "@/features/progress/components"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/skill-bar"|from "@/features/progress/components"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/lib/progress"|from "@/features/progress/lib"|g'
```

- [ ] **Step 5.6: Update API route import**

`src/app/api/progress/route.ts` imports from `@/features/progress/lib`.

- [ ] **Step 5.7: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS

- [ ] **Step 5.8: Commit**

```bash
git add -A
git commit -m "refactor: move progress feature to src/features/progress (components, lib, page under (dashboard) route group)"
```

---

### Task 6: Move Sessions Feature

**Files:**

- Move: `src/components/session-detail-screen.tsx` → `src/features/sessions/components/session-detail-screen.tsx`
- Move: `src/components/session-review.tsx` → `src/features/sessions/components/session-review.tsx`
- Move: `src/app/sessions/[id]/page.tsx` → `src/app/(dashboard)/sessions/[id]/page.tsx`
- Create: `src/features/sessions/lib/session.ts` (session helpers)
- Create: `src/features/sessions/types.ts`
- Modify: Session detail page imports from features
- Note: API routes `src/app/api/sessions/[id]/route.ts` and `src/app/api/sessions/[id]/end/route.ts` stay in `src/app/api/sessions/` (shared)

**Interfaces:**

- Consumes: Tasks 1-3
- Produces: `src/features/sessions/*`, `src/app/(dashboard)/sessions/*`

- [ ] **Step 6.1: Move session components**

```bash
git mv src/components/session-detail-screen.tsx src/features/sessions/components/session-detail-screen.tsx
git mv src/components/session-review.tsx src/features/sessions/components/session-review.tsx
```

- [ ] **Step 6.2: Move session detail page**

```bash
git mv src/app/sessions/\[id\]/page.tsx src/app/\(dashboard\)/sessions/\[id\]/page.tsx
```

- [ ] **Step 6.3: Create session lib and types**

```ts
// src/features/sessions/lib/session.ts
export function formatSessionDuration(seconds: number): string { ... }
```

```ts
// src/features/sessions/types.ts
export type { Session, SessionDetail, SessionListItem } from "@/shared/lib/types";
```

- [ ] **Step 6.4: Barrel exports**

```ts
// src/features/sessions/components/index.ts
export { default as SessionDetailScreen } from "./session-detail-screen";
export { default as SessionReview } from "./session-review";
```

```ts
// src/features/sessions/lib/index.ts
export * from "./session";
```

- [ ] **Step 6.5: Update imports**

```bash
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/session-detail-screen"|from "@/features/sessions/components"|g'
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/session-review"|from "@/features/sessions/components"|g'
```

- [ ] **Step 6.6: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS

- [ ] **Step 6.7: Commit**

```bash
git add -A
git commit -m "refactor: move sessions feature to src/features/sessions (components, lib, detail page under (dashboard) route group)"
```

---

### Task 7: Move Settings Feature

**Files:**

- Move: `src/components/settings-screen.tsx` → `src/features/settings/components/settings-screen.tsx`
- Move: `src/app/settings/page.tsx` → `src/app/(dashboard)/settings/page.tsx`
- Create: `src/features/settings/lib/settings.ts`
- Create: `src/features/settings/types.ts`
- Modify: Settings page imports from features
- Note: API route `src/app/api/ai/test/route.ts` stays in shared API

**Interfaces:**

- Consumes: Tasks 1-3
- Produces: `src/features/settings/*`, `src/app/(dashboard)/settings/*`

- [ ] **Step 7.1: Move settings component**

```bash
git mv src/components/settings-screen.tsx src/features/settings/components/settings-screen.tsx
```

- [ ] **Step 7.2: Move settings page**

```bash
git mv src/app/settings/page.tsx src/app/\(dashboard\)/settings/page.tsx
```

- [ ] **Step 7.3: Create lib, types, barrels**

```ts
// src/features/settings/lib/settings.ts
export function validateAiConfig(config: unknown): AiConfig { ... }
```

```ts
// src/features/settings/types.ts
export type { AiConfig, ProviderId } from "@/shared/lib/types";
```

```ts
// src/features/settings/components/index.ts
export { default as SettingsScreen } from "./settings-screen";
```

```ts
// src/features/settings/lib/index.ts
export * from "./settings";
```

- [ ] **Step 7.4: Update imports**

```bash
find src -name "*.ts" -o -name "*.tsx" | xargs sed -i 's|from "@/components/settings-screen"|from "@/features/settings/components"|g'
```

- [ ] **Step 7.5: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS

- [ ] **Step 7.6: Commit**

```bash
git add -A
git commit -m "refactor: move settings feature to src/features/settings (component, lib, page under (dashboard) route group)"
```

---

### Task 8: Move Docs Feature

**Files:**

- Move: `src/components/docs-layout.tsx` → `src/features/docs/components/docs-layout.tsx`
- Move: `src/components/mdx-components.tsx` → `src/features/docs/components/mdx-components.tsx`
- Move: `src/components/mdx-copy-button.tsx` → `src/features/docs/components/mdx-copy-button.tsx`
- Move: `src/lib/docs.ts` → `src/features/docs/lib/docs.ts`
- Move: `src/lib/docs-server.ts` → `src/features/docs/lib/docs-server.ts`
- Move: `src/lib/doc-types.ts` → `src/features/docs/lib/doc-types.ts`
- Create: `src/features/docs/types.ts`
- Note: Pages in `src/app/docs/` stay unchanged (they import from features)

**Interfaces:**

- Consumes: Tasks 1-3
- Produces: `src/features/docs/*`

- [ ] **Step 8.1: Move docs components**

```bash
git mv src/components/docs-layout.tsx src/features/docs/components/docs-layout.tsx
git mv src/components/mdx-components.tsx src/features/docs/components/mdx-components.tsx
git mv src/components/mdx-copy-button.tsx src/features/docs/components/mdx-copy-button.tsx
```

- [ ] **Step 8.2: Move docs lib**

```bash
git mv src/lib/docs.ts src/features/docs/lib/docs.ts
git mv src/lib/docs-server.ts src/features/docs/lib/docs-server.ts
git mv src/lib/doc-types.ts src/features/docs/lib/doc-types.ts
```

- [ ] **Step 8.3: Create types and barrels**

```ts
// src/features/docs/types.ts
export type { DocPage, DocSection } from "@/features/docs/lib/doc-types";
```

```ts
// src/features/docs/components/index.ts
export { default as DocsLayout } from "./docs-layout";
export { default as MDXComponents } from "./mdx-components";
export { default as MDXCopyButton } from "./mdx-copy-button";
```

```ts
// src/features/docs/lib/index.ts
export * from "./docs";
export * from "./docs-server";
export * from "./doc-types";
```

- [ ] **Step 8.4: Update imports in docs pages**

```bash
find src/app/docs -name "*.tsx" | xargs sed -i 's|from "@/components/docs-layout"|from "@/features/docs/components"|g'
find src/app/docs -name "*.tsx" | xargs sed -i 's|from "@/components/mdx-components"|from "@/features/docs/components"|g'
find src/app/docs -name "*.tsx" | xargs sed -i 's|from "@/components/mdx-copy-button"|from "@/features/docs/components"|g'
find src/app/docs -name "*.tsx" | xargs sed -i 's|from "@/lib/docs"|from "@/features/docs/lib"|g'
find src/app/docs -name "*.tsx" | xargs sed -i 's|from "@/lib/docs-server"|from "@/features/docs/lib"|g'
find src/app/docs -name "*.tsx" | xargs sed -i 's|from "@/lib/doc-types"|from "@/features/docs/lib"|g'
```

- [ ] **Step 8.5: Verify**

```bash
pnpm typecheck
pnpm build
```
Expected: PASS

- [ ] **Step 8.6: Commit**

```bash
git add -A
git commit -m "refactor: move docs feature to src/features/docs (components, lib)"
```

---

### Task 9: Final Verification & Cleanup

**Files:**

- Remove: Empty `src/lib/` directory (if empty)
- Remove: Empty `src/components/` directory (if empty)
- Remove: Empty `src/hooks/` directory (if empty)
- Verify: All imports resolve, no dead code

**Interfaces:**

- Consumes: Tasks 1-8 complete
- Produces: Clean repository with new structure

- [ ] **Step 9.1: Remove empty old directories**

```bash
rmdir src/lib 2>/dev/null || true
rmdir src/components 2>/dev/null || true
rmdir src/hooks 2>/dev/null || true
```

- [ ] **Step 9.2: Full verification**

```bash
pnpm typecheck
pnpm build
```

- [ ] **Step 9.3: Run mock E2E test** (per `docs/development/testing.md`)

Start mock provider, run through:

- Test connection (Settings)
- Start each mode (Free, Roleplay, Guided, Adaptive)
- Turn with correction + new word
- Hint
- End session → review
- Progress dashboard
- Session detail
- Export

- [ ] **Step 9.4: Browser console check**

Open `http://localhost:3000`, verify no errors in DevTools console.

- [ ] **Step 9.5: Cleanup test data**

```bash
rm -rf data/jingo.db* 2>/dev/null || true
# Clear localStorage jingo.aiConfig.v1 in browser
```

- [ ] **Step 9.6: Final commit**

```bash
git add -A
git commit -m "refactor: complete domain-driven restructure — all features under src/features, shared under src/shared, route groups (talk)/(dashboard)"
```

---

## Rollback Points

Each task commits independently. To rollback:

```bash
git reset --hard HEAD~1  # Undo last task
```

---

## Execution Order Summary

1. **Task 1:** Scaffolding + barrels (creates structure)
2. **Task 2:** Shared lib (foundation — features depend on this)
3. **Task 3:** Shared UI + components (AppShell, HUD primitives)
4. **Task 4:** Talk feature (most complex — components, hooks, API routes, route group)
5. **Task 5:** Progress feature
6. **Task 6:** Sessions feature
7. **Task 7:** Settings feature
8. **Task 8:** Docs feature
9. **Task 9:** Cleanup + full E2E verification

---

## Plan Complete

Saved to `docs/superpowers/plans/2026-12-17-domain-driven-restructure.md`.

**Please review the plan. Which execution approach would you prefer?**

- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** — I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end.

**For this plan I recommend Subagent-driven**, because the 9 tasks have strict dependency ordering (each consumes previous tasks' interfaces), import updates are error-prone, and a shipped mistake would require reverting multiple commits. Independent review per task catches import/path errors early.

Does the plan capture what you want, and which approach should we use?
