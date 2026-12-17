# Design System

Jingo's UI is a dark, premium **JARVIS / Iron Man–inspired HUD**: deep navy-black glass panels, arc-reactor cyan for interaction, Iron Man gold for energy and emphasis, ember coral for corrections, signal green for success. The guiding idea: **a calm, high-tech cockpit that makes the conversation and your numbers feel alive — premium and cinematic, but still instantly readable.**

## Direction and guardrails

Do **not** drift into generic "AI slop" or cluttered sci-fi:

- No pastel/rainbow palettes, no light editorial surfaces (cream/teal/coral tokens are gone).
- No nested panels inside panels beyond the small stat tiles already shown inline; no `rounded-3xl`/pill soup.
- No decorative emoji, no feature-marketing hero copy, no fake telemetry or numbers.
- Motion is purposeful: orbit rings, a slow scanline inside panels, reactor pulse, bar growth/rise, fades. Never animate body text or layout-shifting elements.
- Overlay effects (body scanlines/vignette, panel scanlines) are `pointer-events-none` and subtle.
- Language policy: the UI and coaching copy are English. Telugu script appears only in chat for new-word meanings (`newWords[].meaningTelugu`) and always uses `.telugu`; never uppercase or letter-space it.

## Tokens (`src/app/globals.css`)

All colours, fonts, motion tokens and keyframes are Tailwind v4 `@theme` tokens. Use token utilities (`bg-abyss`, `text-arc-200`, `border-arc-400/15`, `text-gold-300`, …) rather than raw hex values, except the small `#02131b` button text baked into `.hud-btn-primary` and a few gradient stop classes.

### Palette

| Token family | Role | Key values |
| --- | --- | --- |
| `void`, `abyss`, `panel`, `panel-2`, `line`, `line-2` | Page and panel surfaces, borders | `void #03080f` (page + body grid/radial glows), `abyss #050d16`, `panel #08141f`, `panel-2 #0c1d2c`, `line #143044` |
| `arc-50 … 900` | Primary interaction accent: active nav, buttons, links, new words, gauges, chart bars, focus rings | `arc-100 #cff9ff`, `arc-200 #9df2ff`, `arc-300 #5fe7ff`, `arc-400 #2ed7ff` (glow), `arc-500 #0fbde8`, `arc-600 #0696bf`, `arc-700 #0a7494`, `arc-900 #0d3848` |
| `gold-100 … 800` | Energy / level / primary CTA: level badge, "Start talking"/"End & review", streak, focus areas, hints, rating gauge | `gold-100 #fff0cc`, `gold-200 #ffdf9a`, `gold-300 #ffcb63`, `gold-400 #ffb53a`, `gold-500 #f59e1b`, `gold-600 #c97a0a` |
| `ember-100 … 800` | Corrections, errors, delete hover, listening mic | `ember-200 #ffc2b8`, `ember-300 #ff9788`, `ember-400 #ff6b5b` (glow), `ember-500 #ef4438` |
| `signal-300 … 800` | Success, online pulses, "What went well", "Words kept" stat | `signal-300 #8dffcf`, `signal-400 #3cf5aa` (glow), `signal-500 #10cf82` |
| `ink-50 … 800` | Text on dark, dividers, muted borders | `ink-50 #f2fbff` (primary), `ink-100 #d8f2fb`, `ink-200 #aedbec`, `ink-300 #82bacf` (body secondary), `ink-400 #5f96ad` (meta/labels), `ink-500 #46758b` (faint/placeholder), `ink-600 #345869` |

Contrast: body text is `ink-100`/`ink-50`; secondary `ink-200`/`ink-300`; meta/labels `ink-400`; avoid `ink-500`/`ink-600` for essential copy.

### Typography

Loaded via `next/font/google` in `src/app/layout.tsx` (self-hosted, CSS variables on `<html>`):

| Token | Stack | Use |
| --- | --- | --- |
| `font-display` | Orbitron → Bahnschrift/Segoe UI | Page titles (`h1`, 24–32px, `font-bold tracking-wide`), section headings (`text-[11px] uppercase tracking-[0.18em]`), buttons, big stat numbers, wordmark |
| `font-sans` (default) | Rajdhani → Segoe UI/system-ui | Body copy, descriptions, inputs, chat messages (~15px, weight 500/600) |
| `font-mono` | JetBrains Mono → Cascadia Mono/Consolas | Micro-labels (`.hud-label`), timers, meta lines, model names, URLs, examples, small chips |
| `.telugu` | Noto Sans Telugu → Gautami/Nirmala UI | Chat new-word meanings only (`.telugu` values inside `meaningTelugu`). Line-height 1.85. |

`.hud-label` = JetBrains Mono 10px uppercase, letter-spacing 0.22em, cyan-tinted. Use it for panel eyebrows/meta rather than body copy.

### Shape, borders, elevation

- **`.hud-panel`** — glass gradient (`panel` → `abyss`), 1px `rgba(95,231,255,0.14)` border, 6px radius, inset top highlight + deep drop shadow, `backdrop-filter: blur(12px)`, and glowing cyan corner brackets on top-left/bottom-right (`::before`/`::after`). `.hud-panel-quiet` dims brackets to 40%.
- **`.scanline`** — absolutely positioned 1px cyan light bar that sweeps a panel top→bottom over 7s (`scan-y`). Panels with it must be `relative overflow-hidden`.
- **`.hud-grid-bg`** — faint 22px cyan grid (used on the activity chart).
- **`.hud-skeleton`** — shimmering dark panel placeholder for page loading.
- **`.scroll-slim`** — thin cyan-tinted scrollbar for message lists/word bank.
- Small tiles/chips/callouts: `rounded`/`rounded-md` (4–6px). Cards are `rounded-lg` only for hero blocks. Never exceed 12px radius on panels.
- Dividers: `border-arc-400/10`–`/15`; lists `divide-y divide-arc-400/10`; stat grids `gap-px bg-arc-400/10` with cells `bg-abyss/55`.

### Buttons

- `.hud-btn-primary` — cyan gradient (`arc-200 → arc-400 → arc-500`), dark text `#02131b`, Orbitron 12px bold uppercase tracking 0.14em, radius 4px, cyan glow shadow; lifts on hover; disabled at 35% opacity/saturation.
- `.hud-btn-gold` — gold gradient, dark brown text, gold glow. Use for primary conversation CTAs ("Start talking", "End & review", "Finish & review", empty-state CTA).
- `.hud-btn-ghost` — translucent dark with cyan border/text, cyan glow on hover; secondary actions ("Test connection", "Export backup", "Read transcript").
- Compact text/icon buttons use `font-mono text-[10px] uppercase tracking-[0.14em]` with border + tinted background on hover. Destructive hover uses `ember-*`.

### Inputs

- `.hud-input` — dark translucent field (`rgba(4,13,21,0.75)`), 1px cyan-tinted border, radius 4px, inner shadow, cyan border + glow on `:focus`. `<select>` options use dark background. Apply directly or via `className="hud-input …"`.

### Callouts

- `.hud-callout` — base flex row (`gap 0.55rem`, radius 4px, 1px border, 12px text) with tone modifiers:
  - `.hud-callout-arc` — info/neutral cyan
  - `.hud-callout-gold` — warnings, notices, hints
  - `.hud-callout-ember` — errors, corrections
  - `.hud-callout-signal` — success/connection ok

### Motion

Defined in `globals.css` and exposed as Tailwind `animate-*` utilities where useful:

- `fade-up` (`animate-fade-up`, 0.55s ease-out) — screen/section entry, staggered with `[animation-delay:…]`.
- `fade-in` (`animate-fade-in`, 0.35s) — typing indicator/transient callouts.
- `scan-y` (`.scanline`, `animate-scan`) — panel scan sweep.
- `spin` slow / `spin-rev` — arc-reactor segmented rings (`.reactor-spin-slow`, `.reactor-spin-rev`).
- `reactor-pulse` (`.reactor-core`, `.reactor-glow-pulse`, `animate-core`) — core breathing glow.
- `shimmer` (`.hud-skeleton`, `animate-shimmer`) — loading skeleton.
- `bar-grow` (`animate-bar-grow`, scaleX) — skill/accuracy bars grow on mount.
- `bar-rise` (`animate-bar-rise`, scaleY) — 14-day chart bars rise on mount (staggered `animationDelay`).
- `pulse-dot` (`animate-pulse-dot`) — online/status dots.
- `pulse-ring` (`.listening-ring`) — ember pulse around active mic.
- `dot-bounce` (`.typing-dot`) — three cyan bouncing typing dots.
- `gauge-fill` (`.gauge-arc` + `.gauge-arc-glow`) — radial gauge stroke animates to `--dash-to` via `stroke-dashoffset`.
- `flicker` — available token, use sparingly.
- `prefers-reduced-motion: reduce` collapses all animation/transition durations to 0.001ms, removes animation delays, forces one iteration, hides `.scanline` and the static body scanline overlay (vignette stays), and sets `scroll-behavior: auto`. Keep these rules if you add motion.
- Keyboard focus uses a global `:focus-visible` arc-cyan outline; `.hud-input` keeps its custom focus border/glow instead.

## Layout and navigation (`app-shell.tsx`)

- Full-height flex column; sticky header (`z-40`, `h-16`, `bg-void/80 backdrop-blur-xl`) with a top gradient cyan hairline, brand = small rotating-on-hover `ArcReactor` + Orbitron "JINGO" glow wordmark + mono "English // Practice Core".
- Desktop nav (`hidden sm:flex`): numbered links `01 Talk`, `02 Progress`, `03 Settings` (Orbitron 11px uppercase tracking 0.2em); active route is `arc-200` with a glowing 2px cyan underline; plus a `Local Core` pulse-dot status at `lg+`.
- Main container: `max-w-5xl`, `px-5 sm:px-8`, `pt-8 sm:pt-10`, `pb-28 sm:pb-16`. Individual screens constrain themselves (`max-w-3xl` for Talk/Settings/detail, full width for Progress).
- Mobile (`< sm`): fixed bottom nav (`bg-void/85 backdrop-blur-xl`, top cyan border) with lucide icons + small display labels; active item glows cyan with a top indicator line; respects `env(safe-area-inset-bottom)`.
- Footer (`hidden sm:block`): hairline top border with two mono status captions ("Jingo // Personal English Protocol", "Data stays on this machine").
- Global body: fixed dark void with faint cyan/amber radial glows + 52px cyan grid, plus a fixed `body::after` scanline/vignette overlay (`z-60`, `pointer-events-none`).

## Shared HUD primitives (`components/hud.tsx`)

- **`ArcReactor({ size?, className? })`** — decorative inline SVG arc reactor: dashed/segmented outer rings rotating slowly, counter-rotating gold + cyan inner rings, 8 coil notches, pulsing glowing core. Used in header (38px), Talk setup hero (176px), summary/detail/empty states (~70–190px). `aria-hidden`.
- **`RadialGauge({ value, max?, display, label, sublabel?, size?, tone?, className? })`** — circular SVG gauge (`tone: "arc" | "gold" | "ember"`), tick ring, glowing animated progress arc, centered Orbitron readout + HUD label + optional sublabel. Used for level overall (`gold`, size 136) in Progress and SessionRatingBlock (size 132).

## Component inventory

### `skill-bar.tsx`

Props: `label: string`, `value: number`, `max?: number` (default 5). HUD label + mono `value / max`, then a 6px cyan-bordered track with a cyan gradient fill (`arc-600 → arc-400 → arc-200`, glow) that animates width via `animate-bar-grow`.

### `message-bubble.tsx`

- **User**: right-aligned; HUD eyebrow "You // Learner" in gold; gold-tinted gradient bubble (`rounded-md rounded-br-none`, gold border, gold glow), max 88%/78% width.
- **Coach**: full-width glass block (`rounded-md`, cyan border/tint) with header row: pulsing cyan dot + Orbitron "J.A.R.V.I.S." + mono "Coach", right-aligned "Listen" button (only when `onSpeak` passed). Message text `max-w-[64ch]`.
- **Callouts under the coach message** in order:
  - `hintTelugu` — gold callout, "Hint // Reply helper" with lightbulb, English text (legacy field name; legacy Telugu values are hidden).
  - `correction` — ember callout, "Correction" with triangle icon + category chip, `was` struck original, `now` bold corrected, English explanation (legacy Telugu values are hidden).
  - `newWords` — arc callout "New Lexicon" with book icon, term + Telugu meaning with `.telugu` + example. This is the only Telugu rendered in the UI.
  - `suggestedReplies` — compact corner-arrow chips (arc border, cyan hover glow), only when `onSuggest` passed; disabled via `suggestionsDisabled`.
- Props: `message`, `onSpeak?`, `onSuggest?`, `suggestionsDisabled?`. Used in chat and session detail (without handlers there).

### `session-review.tsx`

Shared review blocks used by the Talk summary stage and the session detail page:

- `SessionSummaryBlock({ summary })` — HUD label "Debrief // Summary" + paragraph; two-column (`sm:grid-cols-2`) panels: "What went well" (signal green, `CircleCheck`) and "Next time, focus on" (gold, `Target`) with glowing dot lists and friendly empty fallbacks.
- `SessionRatingBlock({ rating })` — HUD label "Estimated level", gold level tile (`A1`…`C1`) + rubric note, right-side `RadialGauge` (`gold`, `/ 5`); 2-column `SkillBar`s (Grammar, Vocabulary, Fluency, Task completion); English coach note in a gold-accented panel (`Coach note`); legacy comments containing Telugu are hidden.

### Screen anatomy

#### Talk — setup (`talk-screen.tsx`)

- Hero header: glass gradient panel with glowing cyan `ArcReactor` on the right (`sm+`), "Jingo Core // Standby" pulse label, Orbitron title "Start a conversation" with cyan glow word, one-line English subtitle.
- If AI settings are missing/incomplete: gold callout "Connect your own AI first" + ghost "Open Settings" link.
- Setup panel (`.hud-panel`): "// How do you want to practise?" heading + provider/model/Change mono link.
- Mode picker: 2×2 selectable cards (Free talk, Roleplay, Guided topic, Smart practice) with icon tile, display title, description, cyan border/glow + dot when selected.
- Topic: `<select class="hud-input">` for roleplay/guided lists; inline note for free/adaptive (derived via `topicForMode`).
- Level: 3-segment control in a bordered dark track (Beginner A1–A2, Intermediate B1, Advanced B2+), selected segment cyan-tinted/glowing.
- Footer row: privacy note + gold "Start talking" button (spinner while starting); error callout above.
- Loading state: two `.hud-skeleton` blocks.

#### Talk — chat

- Slim header row: HUD meta (mode // level), Orbitron session topic, mono clock chip with `Clock` icon, gold "End & review" button.
- Chat panel fits the viewport: `hud-panel flex h-[calc(100dvh-17rem)] min-h-[340px] flex-col overflow-hidden sm:h-[calc(100dvh-15rem)]` with a sweeping `.scanline`. Keep it so the page does not scroll at short window heights (~626px).
- Panel header strip: pulsing dot + "AI Coach // Online"; right-side "Voice on/off" toggle (cyan glowing when on) controlling auto-speak.
- Scrollable messages area (`.scroll-slim`) with `MessageBubble`s; `TypingBubble` ("J.A.R.V.I.S." + three glowing cyan dots) while waiting.
- Composer footer: notice/error/voice-error callouts, dismissible standalone English hint callout, interim transcript line, then mic button (spinner while checking mic permission, ember pulse ring while listening), `.hud-input` textarea (Enter sends, Shift+Enter newline), cyan gradient send button. Voice-error callouts include "Try mic again" and "Type instead" actions, plus "Use offline voice" on network errors when the browser offers an on-device pack. Below: "Get hint" gold ghost chip + keyboard hint.
- Ending asks `window.confirm` if there was at least one user turn.

#### Talk — summary

- Header: signal pulse label "Session complete // Debrief ready", Orbitron topic, mono date/duration meta.
- Panel with `.scanline`: warning callout (if AI review failed), 3-column stat tiles (Your turns cyan, Corrections gold, Practice time cyan) with glowing display numbers, then `SessionSummaryBlock`, divider, `SessionRatingBlock` (or a calm "no AI rating was available" note).
- Action row: cyan "Practise again", ghost "Read transcript" link to `/sessions/[id]`, "View progress →" text link.

#### Settings (`settings-screen.tsx`)

- Header: HUD label "System Config // AI Uplink", title "AI settings" with glowing "settings", short description; max-w-3xl.
- Main panel: "// Provider" heading + preset description + "Saved" signal chip.
- Provider list: 2-col radio-style cards with numbered/checked square tile, display label + description (OpenAI, Anthropic, Gemini, OpenRouter, Custom, Ollama); selecting resets model/base URL to preset and clears key.
- Fields (`.hud-input`, mono for model/key/URL): model with `datalist` + example model chips, API key (password with eye toggle; optional for Ollama/custom), base URL with helper text.
- Feedback callouts: error (ember), info (arc), test result (signal ok / ember failed with "Connection works/failed").
- Actions: cyan "Save settings", ghost "Test connection" (spinner + inline result), mono destructive "Remove saved settings" on the right.
- Key-safety notes panel (`.hud-panel-quiet`) with signal shield icon and 4 pillars incl. `data/jingo.db` code chip.

#### Progress (`progress-screen.tsx`)

- Header: HUD label "Telemetry // Progress Core", title "Your progress" with glowing "progress", explanatory line; ghost "Export backup" button.
- Empty state (no sessions): `.hud-panel` with `.scanline`, centered `ArcReactor`, HUD label "System idle // Awaiting first session", headline, copy, gold CTA link to Talk.
- Stats panel: 4 cells (2 cols mobile, 4 `sm+`) separated by 1px cyan hairlines — Conversations, Practice time, Current streak (gold), Words kept (signal) — each with tiny icon, HUD label, glowing Orbitron number + suffix, hint.
- Level estimate + Speaking accuracy side by side at `md+`:
  - Level: `RadialGauge` (overall `/ 5`, gold) + gold level tile + rated-session count + 4 `SkillBar`s + rubric disclaimer; or arc-tinted note when no ratings.
  - Accuracy: glowing big Orbitron corrections-per-100 number, arc→gold gradient bar, 3-col Words/Turns/Fixes strip under hairline, explanatory note.
- Daily practice panel: `.hud-grid-bg` chart box, 14 cyan gradient bars with glow rising via `animate-bar-rise` (staggered; zero days = 1px cyan/25 line, hover turns gold), mono labels every other day on mobile, tooltip with minutes/sessions, total-minutes chip.
- Mistakes to watch + Word bank side by side at `md+`: `divide-y divide-arc-400/10`; mistake category heading in ember with glowing dot + mono fix count, latest example `was` struck ember / `now` bold ink (no Telugu explanation rendered). Word bank scrollable (`max-h-[420px] scroll-slim`) with cyan-bold term, mono "seen ×N" chip, English example (meanings stay in chat).
- Recent conversations panel: `divide-y` link rows (hover `bg-arc-400/[0.045]`), display topic, mono meta line, 2-line summary clamp, right side gold rating chip `A2 · 3.6/5` + arrow; in-progress sessions get a gold "In progress" chip.
- Loading skeleton: `.hud-skeleton` blocks. Error state: centered `.hud-panel` with `ArcReactor`, message and cyan "Try again".

#### Session detail (`session-detail-screen.tsx`)

- Top row: mono "← Progress" back link and mono "Delete conversation" text button (ember hover, confirm before delete → `/progress`).
- Review panel (`.hud-panel` with `.scanline` and faint `ArcReactor` top-right): HUD meta (mode // level // In progress), Orbitron topic, mono date/duration/turns/corrections, 3-col stat tiles (turns/corrections/time), error/warning callouts; if unfinished, gold panel with "Finish & review"; then `SessionSummaryBlock` / `SessionRatingBlock` separated by cyan hairlines (or "No AI rating was saved" note).
- Transcript panel: `MessageSquareText` icon + "// Transcript" heading and sub, then `MessageBubble` list (no speak/suggest handlers).
- Footer: centered cyan "Start a new conversation" link.

## Interaction patterns

- Primary action: `.hud-btn-primary` (cyan) on Settings/retry/transcript/empty progress; `.hud-btn-gold` for conversation flow CTAs (Start talking, End & review, Finish & review, Practise again). Secondary: `.hud-btn-ghost`. Destructive: mono text with ember hover; full delete confirm.
- Inputs: `.hud-input`; focus is cyan border + outer glow; selects need dark option backgrounds (already in `globals.css`).
- Loading: `Loader2` spinner (`animate-spin`) inside buttons; `.hud-skeleton` blocks for page loads.
- Confirmations: native `window.confirm` for ending with turns and deleting a session.
- Empty states use short calm sentences plus the `ArcReactor` motif where space allows (Progress empty state, error panels), not filler illustrations.

## Accessibility and responsiveness

- Use semantic landmarks (`header`, `main`, `nav`, `section`), `aria-current="page"` on active nav, `aria-pressed` on toggles, and labels/`sr-only` text for icon-only controls (mic, send, dismiss).
- Decorative SVGs/scanlines get `aria-hidden` and `pointer-events-none`.
- Mobile-first: single column by default; two-column layouts turn on at `sm`/`md`; the mobile bottom nav is the only fixed element besides the sticky header.
- Maintain visible focus styles; cyan focus rings via `.hud-input:focus` or Tailwind focus utilities; do not remove outlines without a replacement.
- Chat new-word Telugu meanings always get `.telugu`; never uppercase or letter-space them.
- Respect reduced motion; never rely on animation alone to convey state (e.g. selected cards also change border/text/dot).

## Checklist for new UI

1. Uses tokens, not raw hex (the few exceptions in `globals.css` / gradient stops).
2. Wraps content in `.hud-panel` (with `.scanline` only where it won't obscure controls), uses `.hud-label` for eyebrows/meta and `.hud-btn-*`/`.hud-input` for controls.
3. Icons are functional and small (14–18px) in cyan/gold/ember/signal tones; avoids padding icon tiles except mode/provider pickers and the level badge.
4. Display headings/labels use Orbitron intentionally; body copy uses Rajdhani at readable sizes (≥13px meta, 15px body); Telugu new-word meanings have `.telugu`.
5. Lists use cyan hairline dividers; stat grids use `gap-px bg-arc-400/10`.
6. All animations respect the reduced-motion block; no new continuous animations on text inputs or buttons.
7. Works at 360px wide and at ~626px tall without breaking the chat layout; overlays never block clicks.
8. Reuses `ArcReactor`, `RadialGauge`, `MessageBubble`, `SessionSummaryBlock`, `SessionRatingBlock`, `SkillBar` instead of duplicating them.
