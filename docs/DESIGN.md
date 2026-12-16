# Design System

Maatalu's UI is intentionally quiet and editorial. It was redesigned from an earlier "AI-generated" look to remove visual clichés and keep attention on the conversation and the numbers. The guiding idea: **warm paper, dark ink, one accent colour, real typography, no decoration that does not carry meaning.**

## What "unslop" means here

Do **not** add any of the following back:

- Gradient or patterned page backgrounds, blur blobs, decorative grids, coloured glows.
- Heavy or coloured shadows, floating/elevated cards, deeply rounded containers (`rounded-3xl`/`rounded-[2rem]`), nested cards inside cards.
- Icon-in-a-coloured-rounded-square decorations, icon-only feature rows, or decorative emoji.
- Uppercase micro-labels with wide letter-spacing ("YOUR PROGRESS", eyebrow pills, badges).
- Pill soup: rounded-full status chips, rating pills, tone-coloured stat chips, rainbow skill bars.
- Marketing hero sections on app screens; Talk opens directly on the practice setup.
- Animations beyond a subtle fade; no bouncing/spring entrances (`animate-rise` was removed).

If a new element feels like it needs decoration to look finished, use spacing, a hairline divider, or type hierarchy instead.

## Tokens (`src/app/globals.css`)

All colours and fonts are Tailwind v4 `@theme` tokens. Use token utilities (`bg-cream-50`, `text-ink-600`, `border-cream-200`, `bg-teal-700`, …) rather than arbitrary hex values, except the card surface `#fffdf9` which is baked into `.card`.

### Palette

| Token family | Role | Key values |
| --- | --- | --- |
| `cream-50 … 400` | Paper background, surfaces, hairlines, muted borders | `cream-50 #faf8f3` (page), `cream-100 #f3efe6`, `cream-200 #e7e0d3` (hairlines), `cream-300 #d5ccba` (inputs/outlines), `cream-400 #b3a894` |
| `ink-950 … 300` | Text and dark solid buttons | `ink-950 #1b1d1b` (primary text), `ink-900`, `ink-800`, `ink-700`, `ink-600 #5f6862` (secondary), `ink-500 #79817c` (meta/labels), `ink-400 #989f9a` (faint), `ink-300` (borders) |
| `teal-50 … 900` | Single accent: primary actions, progress bars, links, active mobile nav, new-word callout | `teal-600 #256b64`, `teal-700 #1b5750` (bars, primary button), `teal-800 #164741`, `teal-900 #123934` |
| `coral-50 … 700` | Corrections and error callouts | `coral-50`, `coral-200`, `coral-500 #bb5a43` (left border), `coral-700 #853a2a` |
| `amber-50 … 800` | Hints, warnings, focus areas | `amber-50`, `amber-200`, `amber-500/600`, `amber-800` |

Contrast: body text is `ink-950`/`ink-900`; secondary text `ink-600`/`ink-500`; avoid using `ink-400` for essential text.

### Typography

| Token | Stack | Use |
| --- | --- | --- |
| `font-display` | Georgia, Iowan Old Style, Palatino Linotype, Book Antiqua, serif | Page titles (`h1`), big stat numbers, wordmark, session title |
| `font-sans` (default) | Segoe UI Variable Text, Segoe UI, system-ui, … | All UI and body text |
| `font-mono` | Cascadia Mono, SFMono-Regular, Consolas, … | Model names, base URLs, file paths |
| `.telugu` | Noto Sans Telugu, Gautami, Nirmala UI, Segoe UI | Every Telugu string (correction explanations, hints, meanings, comments). Has line-height 1.8. |

Scale in practice: page title `text-3xl` (30px) `font-display tracking-tight`; big numbers `font-display text-3xl`–`text-4xl`; section heading `text-base font-semibold` (card titles) or `text-[13px] font-semibold` (inner labels, normal case, no tracking); body `text-sm`/`text-[15px]`; meta `text-xs`/`text-[13px]` in `ink-500`/`ink-600`.

### Shape, borders, elevation

- `.card` — `border: 1px solid cream-200; background: #fffdf9; border-radius: 0.75rem` (12px). No shadow. Everything sits flat on `cream-50`.
- Buttons and inputs: `rounded-lg` (8px); compact text buttons/links `rounded-md`/`rounded`.
- User chat bubble is the one expressive shape: `rounded-2xl rounded-br-md bg-ink-950 text-cream-50`.
- Callouts (correction, hint, new words): `rounded-r-md border-l-2 … py-2 pl-3.5 pr-3` with a very light tinted background (`coral-50/60`, `amber-50/60`, `teal-50/50`).
- Dividers: `border-cream-200` hairlines; lists use `divide-y divide-cream-200`.

### Motion

- `.fade-in` — 0.2s opacity fade for new chat messages and the typing indicator.
- `.typing-dot` — three small bouncing dots in `ink-400`.
- `.listening-ring` — coral pulse ring around the active mic button.
- Skill bars animate width over 500ms.
- `prefers-reduced-motion: reduce` disables `fade-in`, `listening-ring`, `typing-dot` and sets scroll-behavior to auto. Keep these rules if you add motion.

## Layout and navigation (`app-shell.tsx`)

- Max width `max-w-3xl` (768px) centered, `px-5 sm:px-6`; main padding `pt-7 pb-24 sm:pb-14 sm:pt-10` (bottom padding leaves room for mobile nav).
- Sticky header (`h-14`) with `bg-cream-50/95 backdrop-blur` and a bottom hairline: serif "Maatalu" wordmark + hidden-on-mobile "Telugu → English" text; desktop nav is plain text links with a 2px bottom border for the active route (`border-ink-950 font-semibold`).
- Mobile (`< sm`) uses a fixed bottom nav bar with small lucide icons (Talk, Progress, Settings); active item is `font-semibold text-teal-800`. It respects `env(safe-area-inset-bottom)`.
- No sidebars, no breadcrumbs, no page-level tabs.

## Component inventory

### `skill-bar.tsx`

Props: `label: string`, `value: number`, `max?: number` (default 5). Renders a label/value row (`value` integer as-is, otherwise 1 decimal, with muted `/ max`) and a 6px `cream-200` track with a single `teal-700` fill. No tone/colour prop — all bars are teal.

### `message-bubble.tsx`

- **User**: right-aligned dark ink bubble, max 85%/75% width, whitespace preserved.
- **Coach**: plain flow text — small "Coach" label row with a right-aligned "Listen" text button (only when `onSpeak` is passed), then the message text at `max-w-[62ch]`. No avatar, no bubble.
- **Callouts under the coach message** in order: `hintTelugu` (amber, "Hint · సూచన" with lightbulb), `correction` (coral, "Correction · {category}", struck-through original, bold corrected, Telugu explanation), `newWords` (teal, term + Telugu meaning + example), `suggestedReplies` (outline `rounded-lg` buttons, only when `onSuggest` is passed; disabled via `suggestionsDisabled`).
- Props: `message`, `onSpeak?`, `onSuggest?`, `suggestionsDisabled?`. Used in chat and in session detail (without handlers there).

### `session-review.tsx`

Shared review blocks used by the Talk summary stage and the session detail page:

- `SessionSummaryBlock({ summary })` — "Summary" label + paragraph; two-column (`sm:grid-cols-2`) "What went well" (teal, check icons) and "Next time, focus on" (amber, target icons) lists with friendly empty fallbacks.
- `SessionRatingBlock({ rating })` — "Estimated level" label + note, bordered level box (`A1`…`C1`) and overall `/ 5`; 2-column skill bars (Grammar, Vocabulary, Fluency, Task completion); Telugu comment in a soft cream panel.

### Screen anatomy

#### Talk — setup (`talk-screen.tsx`)

- Plain header: serif "Talk" title + one-line subtitle.
- If AI settings are missing/incomplete: a flat amber callout pointing to Settings (link).
- Mode picker: 4 selectable cards (Free talk, Roleplay, Guided topic, Smart practice) — border highlight + radio-style selection, title + one-line description, no icons.
- Level: 3-segment control (Beginner A1–A2, Intermediate B1, Advanced B2+).
- Topic: chips/buttons for roleplay or guided topic lists; free/adaptive show no topic picker (derived via `topicForMode`).
- Footer row: provider/model summary (or link to Settings) + primary "Start talking" button; error callout above.
- Loading state: two pulsing cream skeleton blocks.

#### Talk — chat

- Slim header row: mode · level meta, serif session topic title, elapsed clock (`tabular-nums`), dark "End & review" button.
- Chat card fits the viewport: `card flex h-[calc(100dvh-16rem)] min-h-[320px] flex-col overflow-hidden sm:h-[calc(100dvh-14rem)]`. Keep this so the page does not scroll at short window heights (~626px).
- Card header strip: "AI coach" + right-side "Auto-speak" text toggle (teal when on) and a listening indicator.
- Scrollable messages area (`.scroll-slim`) with `MessageBubble`s; typing indicator while waiting.
- Transient notice/error callouts, standalone hint callout with dismiss, then composer: textarea (Enter sends, Shift+Enter newline), mic button (coral pulse ring while listening; disabled if unsupported), send button. Suggestion buttons fill/send the draft.
- Ending asks `window.confirm` if there was at least one user turn.

#### Talk — summary

- Header: "Session complete" label, serif topic, date/time meta.
- Stats strip: 3 cells divided by hairlines (`gap-px bg-cream-200`) — practice time, turns, corrections — with serif numbers.
- Review card: warning callout (if the AI review failed), `SessionSummaryBlock`, divider, `SessionRatingBlock` (or a plain "no AI rating was saved" note).
- Action row: "Start a new conversation", "Read transcript" link to `/sessions/[id]`, "View progress" link.

#### Settings (`settings-screen.tsx`)

- Header "AI settings" + short privacy note.
- Provider list: 6 radio-style stacked options (native radio input styled as a bordered row) with label + description; selecting a provider resets model/base URL to that preset and clears the key.
- Form fields: model (input + example model chips if preset has models), API key (password input with show/hide eye; hidden/noted when not required), base URL (monospace; prefilled preset URL, editable).
- Actions: "Test connection" (outline, shows spinner and inline success/error result) and "Save settings" (primary). "Remove saved settings" as a plain destructive text button at the bottom.
- Key handling notes as a plain info section. Feedback uses flat callouts (`rounded-lg border`), not toasts.

#### Progress (`progress-screen.tsx`)

- Header: serif "Progress" + explanatory line; outline "Export backup" button with download/spinner icon.
- Empty state (no sessions with user turns): centered card inviting the first conversation, link to Talk.
- Stats card: 4 cells (2 cols on mobile, 4 on `sm+`) separated by hairlines — Conversations, Practice time, Current streak, Words kept — serif numbers + small suffix + hint line. No icons.
- Level estimate + Speaking accuracy side by side at `md+`:
  - Level: bordered level box (`A1`…), average `/ 5`, 2-col skill bars, rubric disclaimer; or a soft note when there are no ratings.
  - Accuracy: big serif corrections-per-100 number + inline 3-col Words/Turns/Fixes strip under a hairline + explanatory note.
- Daily practice card: 14 solid `teal-700` bars (zero days = 1px `cream-300` line), labels every other day on mobile, title tooltip with minutes/sessions.
- Mistakes to watch + Word bank side by side at `md+`: `divide-y` rows, latest example with struck original + corrected + Telugu; word bank scrollable (`max-h-[420px] scroll-slim`) with "seen ×N" plain text.
- Recent conversations card: `divide-y` link rows (hover `bg-cream-50`), topic, meta line (mode · level · relative time · duration · turns · corrections), 2-line summary clamp, right side rating `A2 · 3.6/5` in plain text + arrow. In-progress sessions marked with small amber text.
- Loading skeleton: cream pulse blocks. Error state: centered card with "Try again".

#### Session detail (`session-detail-screen.tsx`)

- Top row: "← Progress" back link and a plain "Delete conversation" text button (confirm before delete; navigates to `/progress`).
- Review card: meta line (mode · level · "In progress"), serif `h1` topic, date/duration/turns/corrections line; error/warning callouts; if unfinished, an amber bordered panel with "Finish & review"; then `SessionSummaryBlock` / `SessionRatingBlock` separated by hairlines (or "No AI rating was saved").
- Transcript card: "Transcript" heading + one-line sub, then `MessageBubble` list (no speak/suggest handlers).
- Footer: centered outline "Start a new conversation" link.

## Interaction patterns

- Primary action: solid `ink-950` with `text-cream-50` (chat "End & review", setup "Start talking") or solid `teal-700` with white text (empty-state CTA). Secondary: white/outline with `border-cream-300`, hover `border-teal-600 text-teal-900`. Destructive: plain text `hover:text-coral-700`.
- Inputs: `rounded-lg border border-cream-300 bg-white px-3 py-2.5 text-sm`, focus `border-teal-600 ring-2 ring-teal-600/15`.
- Errors: inline flat callout with `AlertCircle`, `rounded-lg border border-coral-200 bg-coral-50/60 px-3 py-2 text-xs text-coral-700` (amber variant for warnings/info).
- Loading: `Loader2` spinner (`animate-spin`) inside buttons; cream skeleton blocks for page loads.
- Confirmations: native `window.confirm` for ending with turns and deleting a session.
- Empty states are plain sentences inside the card, not illustrations.

## Accessibility and responsiveness

- Use semantic landmarks (`header`, `main`, `nav`, `section`), `aria-current="page"` on active nav, `aria-pressed` on toggles, and labels/`sr-only` text for icon-only controls (mic, send, dismiss).
- Mobile-first: single column by default; two-column layouts turn on at `sm`/`md`; the mobile bottom nav is the only fixed element (besides the sticky header).
- Maintain visible focus styles via Tailwind focus utilities; do not remove outlines without a replacement.
- Telugu text always gets `.telugu`; never uppercase or letter-space it.
- Respect reduced motion.

## Checklist for new UI

1. Uses tokens, not raw hex (except `.card` background).
2. Flat on the page — no nested cards, no shadows, no gradients.
3. Icons are functional and small (14–20px); no icon boxes.
4. Normal-case labels; serif only for titles and key numbers.
5. Lists use hairline dividers; stats use hairline grids.
6. Telugu strings have `.telugu`.
7. Works at 360px wide and at ~626px tall without breaking the chat layout.
8. Reuses `MessageBubble`, `SessionSummaryBlock`, `SessionRatingBlock`, `SkillBar` instead of duplicating them.
