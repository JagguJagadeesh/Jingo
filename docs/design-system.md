---

title: "Design System"
description: "Light HUD tokens, components, and UI patterns"
---

# Design System

A **light, premium HUD**: white/very light surfaces with cyan-tinted glass panels, arc-reactor cyan primary accent, Iron Man gold for energy/level/primary CTAs, ember coral for corrections/errors, signal green for success. Thin grids, orbit rings and gauges. Keep it cohesive and legible — premium, not cluttered marketing fluff. Never put dark-theme light-coloured text on the light background.

## Palette (CSS `@theme` tokens in `src/app/globals.css`)

### Surfaces

| Token     | Hex       | Use                          |
| --------- | --------- | ---------------------------- |
| `void`    | `#ffffff` | Page background (pure white) |
| `abyss`   | `#f8fafc` | Whisper-white subtle depth   |
| `panel`   | `#f1f5f9` | Frosted-white panels         |
| `panel-2` | `#e2e8f0` | Light gray, secondary panels |
| `line`    | `#cbd5e1` | Cool gray dividers, borders  |
| `line-2`  | `#94a3b8` | Muted separators             |

### Accent Colours

| Family         | Tokens                    | Purpose                                                                                                                                                                                         |
| -------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Arc (cyan)** | `arc-50`…`arc-900`        | Primary interaction, system online, links, focus rings — **text uses `arc-700`**, fills `arc-500`                                                                                               |
| **Gold**       | `gold-100`…`gold-900`     | Energy, level, main CTAs — **text uses `gold-700`/`gold-800`**, fills `gold-400/500`                                                                                                            |
| **Ember**      | `ember-100`…`ember-800`   | Corrections, errors, destructive actions — **text uses `ember-700`**                                                                                                                            |
| **Signal**     | `signal-100`…`signal-800` | Success, "what went well", online indicator — **text uses `signal-700`**                                                                                                                        |
| **Ink**        | `ink-50`…`ink-800`        | **Inverted scale**: `ink-50` (#0f172a) is the _darkest_ text, `ink-300`/`ink-400` secondary/meta; `ink-500` and above are nearly white — **never use `ink-500+` for text on light backgrounds** |

**Rules**:

- Avoid raw hex outside `globals.css` and a few gradient stop classes. Use the tokens.
- Text contrast rule: on light surfaces use `text-arc-700`, `text-gold-700/800`, `text-ember-700`, `text-signal-700`, `text-ink-50/100` (body), `text-ink-300` (secondary), `text-ink-400` (meta). Light-on-light classes (`text-arc-200/300`, `text-gold-100/200/300`, `text-ink-600+`) are for tints/icons only, never body text.
- Micro-labels are ≥10px (`text-[10px]`), never `text-[7px]`/`[8px]`/`[9px]`.
- No glow classes (`text-glow-*`), no `.scanline`, no raw-hex glow shadows (`shadow-[0_0_8px_#2ed7ff]`) — do not add them back.

## Typography

| Role    | Font             | CSS Variable     | Use                                                     |
| ------- | ---------------- | ---------------- | ------------------------------------------------------- |
| Display | Orbitron         | `--font-display` | Page titles, headings, buttons, big numbers, HUD labels |
| Sans    | Rajdhani         | `--font-sans`    | Body copy, UI text                                      |
| Mono    | JetBrains Mono   | `--font-mono`    | Metrics, model names, URLs, micro-labels, timestamps    |
| Telugu  | Noto Sans Telugu | `--font-telugu`  | **Only** for `newWords[].meaningTelugu` in chat bubbles |

**Rules**:

- Never uppercase or letter-space Telugu text
- Body copy ≥15px; meta ≥13px; micro-labels 10–11px uppercase tracked
- `.telugu` class applies Telugu font + `line-height: 1.85`

## Core Components (`src/shared/ui/`)

### `ArcReactor`

Animated SVG mark. Props: `size?: number` (default 88), `className?`. Used in headers, empty states, loading.

```tsx
<ArcReactor size={64} className="mx-auto mb-6" />;
```

### `RadialGauge`

Circular progress gauge for ratings.

```tsx
<RadialGauge
  value={3.6}
  max={5}
  display="3.6"
  label="Overall"
  sublabel="/ 5"
  tone="gold"
  size={132}
  className="self-center"
/>;
```

Props: `value: number` (0–5), `max?: number` (default 5), `display?: string`, `label?: string`, `sublabel?: string`, `tone: "gold" | "arc" | "signal"`, `size?: number` (default 120), `className?`.

### `SkillBar`

Horizontal 0–5 bar.

```tsx
<SkillBar label="Grammar" value={3.5} />
<SkillBar label="Vocabulary" value={4} />
<SkillBar label="Fluency" value={3} />
<SkillBar label="Task completion" value={4} />
```

Props: `label: string`, `value: number`, `max?: number` (default 5). Renders HUD label + mono `value / max`, 6px cyan-tinted track with `arc-600 → arc-400 → arc-200` gradient fill (token-based cyan shadow), animated via `animate-bar-grow`.

## CSS Primitives (`src/app/globals.css`)

### Panels

```css
.hud-panel          /* light gradient, 1px line border, radius 16px, corner brackets */
.hud-panel-quiet    /* same but brackets toned down (opacity 0.4) */
```

Corner brackets via `::before`/`::after` (cyan-tinted border). There is no `.scanline` child — do not add one.

### Buttons

```css
.hud-btn-primary    /* cyan gradient, dark text (ink-50), soft shadow — primary actions */
.hud-btn-gold       /* gold gradient, dark text (ink-50) — conversation CTAs */
.hud-btn-ghost      /* light gray bg, ink text — secondary actions */
```

All: `font-display`, uppercase, tracked, `transition`, `disabled` styling.

### Inputs

```css
.hud-input          /* light gray bg (panel-2), ink-50 text, cyan focus ring, placeholder ink-400 */
```

Select options get light backgrounds via base styles.

### Callouts

```css
.hud-callout           /* base flex layout */
.hud-callout-arc       /* cyan border/bg/text — info, system */
.hud-callout-gold      /* gold border/bg/text — hints, warnings, focus */
.hud-callout-ember     /* ember border/bg/text — errors, corrections */
.hud-callout-signal    /* signal border/bg/text — success, "what went well" */
```

### Labels & Utilities

```css
.hud-label           /* mono, 10px, uppercase, tracked, ink-200 */
.hud-line            /* 1px line-colored hairline divider */
.hud-grid-bg         /* 32px line-colored grid background */
.hud-skeleton        /* shimmer loading block */
```

### Animations (respect `prefers-reduced-motion`)

| Token               | Keyframes         | Use                       |
| ------------------- | ----------------- | ------------------------- |
| `animate-fade-up`   | `fade-up` 0.55s   | Page sections entrance    |
| `animate-fade-in`   | `fade-in` 0.35s   | Small elements            |
| `animate-bar-grow`  | `bar-grow` 0.9s   | SkillBar fill             |
| `animate-bar-rise`  | `bar-rise` 0.8s   | Vertical bars             |
| `animate-pulse-dot` | `pulse-dot` 1.8s  | Live indicators           |
| `animate-spin`      | `spin` 1s         | Spinners                  |
| `listening-ring`    | `pulse-ring` 1.4s | Mic button when listening |

Panel/reactor/gauge animations (`.reactor-spin-slow`, `.reactor-core`, `.gauge-arc`, `.typing-dot`) use their keyframes directly.

**Reduced motion**: All animations/transitions collapse to 0.001ms.

## Screen Anatomy

### Talk — Setup

- Header: ArcReactor brand + "Jingo Core // Standby"
- Title: "Start a **conversation**"; subtitle: one sentence
- **Not configured**: gold callout → "Connect your own AI first" + link to Settings
- **Mode picker**: 4 cards (Free talk, Roleplay, Guided topic, Smart practice) with icons, descriptions, selected state (cyan border + tint, pulse dot)
- **Scenario/Topic select** (Roleplay/Guided): native `<select class="hud-input">`
- **Level picker**: 3-button segmented control (Beginner/Intermediate/Advanced), gold highlight when selected
- **Footer**: privacy note + gold "Start talking" button (disabled until configured)

### Talk — Chat

- Top bar: mode // level badge, Orbitron topic, timer (mono `mm:ss`), gold "End & review" button
- Chat card: `h-[calc(100dvh-17rem)] min-h-[340px] sm:h-[calc(100dvh-15rem)]`, `.hud-panel`
  - Header bar: pulsing "AI Coach // Online" dot, VoiceSelector, Auto-speak toggle
  - Message list: `MessageBubble` components, auto-scroll (respects reduced motion)
  - Typing indicator: "J.A.R.V.I.S." + 3 bouncing dots
- Composer bar:
  - Notice (gold callout) / Error (ember callout)
  - Speech recognition error callout with "Try mic again", "Use offline voice", "Type instead"
  - Hint (gold callout with Lightbulb icon, dismissible)
  - Interim transcript (mono italic arc)
  - Mic button (ring animation when listening), textarea (`.hud-input`, Enter=send, Shift+Enter=newline), Send button (cyan gradient)
  - "Get hint" button (gold style), "Voice works best in Chrome/Edge" note

### Talk — Summary

- Header: green pulse dot "Session complete // Debrief ready", topic, date + duration
- Stat tiles (3-col): turns (arc), corrections (gold), time (arc)
- `SessionSummaryBlock` (if summary exists)
- `SessionRatingBlock` (if rating exists) or "No AI rating was available" note
- Actions: gold "Practise again", ghost "Read transcript", arc "View progress"

### Settings

- Header: "Settings // AI Configuration"
- Provider picker: radio cards (6 providers) with label, description, key hint
- Model input, API key input (password, shows "Key saved" when present), Base URL input (prefilled from preset)
- Test connection button (ghost) → arc/signal or ember callout
- Save (primary), Remove saved settings (mono ember hover)
- "How your key is handled" panel (`.hud-panel-quiet` with signal check icon, 4 bullet points)

### Progress

- Header: "Progress // Dashboard" + ArcReactor
- **Empty state**: centered ArcReactor + "Start with one conversation" + gold "Start talking" link
- **Stat strip** (4-col grid): Sessions, Minutes, Turns, Words
- **Level estimate panel**: RadialGauge (gold, overall/5), estimated level badge, 4 SkillBars (Grammar, Vocabulary, Fluency, Task)
- **Accuracy chart**: 14-day CSS bar chart (`animate-bar-rise`, cyan gradient, gold today highlight)
- **Mistakes to watch**: error categories with count + latest example (struck original → corrected)
- **Word bank**: table (term, example, times seen)
- **Recent conversations**: list with topic, meta line, summary preview, rating badge, arrow

### Session Detail

- Top row: back link + ember "Delete conversation" (confirm)
- Review panel (`.hud-panel` + faint ArcReactor top-right): HUD meta, topic, date/duration/turns/corrections, stat tiles, callouts, "Finish & review" panel if unfinished, `SessionSummaryBlock` / `SessionRatingBlock` (or "No AI rating was saved")
- Transcript panel: `MessageSquareText` + "// Transcript" heading, `MessageBubble` list (no speak/suggest handlers)
- Footer: centered cyan "Start a new conversation" link

## Shared Components

### `MessageBubble` (`src/features/talk/components/message-bubble.tsx`)

Renders both user and assistant messages. User messages are right-aligned gold-tinted bubbles; assistant messages are left-aligned HUD bubbles showing:

- Content (Rajdhani, 15px)
- **Correction callout** (ember border): strikethrough original → corrected, English explanation, category badge
- **New words** (arc border): term, `.telugu` meaning, example sentence
- **Hint callout** (gold, from stored `hintTelugu`) — separate from the live hint in chat
- **Suggested replies** (cyan outline chips) — click to send
- **Listen button** (per-message speech synthesis toggle)

### `SessionSummaryBlock` / `SessionRatingBlock` (`src/features/sessions/components/session-review.tsx`)

Shared review UI used verbatim by Talk summary and Session detail.

- **`SessionSummaryBlock`**: "Debrief // Summary" label + summary text; 2-col grid with **What went well** (signal border/bg, CircleCheck icon, strengths) and **Next time, focus on** (gold border/bg, Target icon, focus areas) with calm fallback copy.
- **`SessionRatingBlock`**: Estimated level badge + explanation; `RadialGauge` (gold, overall/5); 2×2 SkillBars (Grammar, Vocabulary, Fluency, Task completion); coach note (gold left-border callout) shown only when the comment contains no Telugu (`containsTelugu()` filter).

### `VoiceSelector` (`src/features/talk/components/voice-selector.tsx`)

Dropdown button + popover list of English voices (sorted `en-IN` first). Stores preference in `localStorage["jingo.voice.v1"]`; "Auto (system)" clears it.

## Interaction Patterns

| Pattern           | Style                                                                          |
| ----------------- | ------------------------------------------------------------------------------ |
| Primary action    | `.hud-btn-primary` (cyan) on Settings/retry/transcript/empty progress          |
| Conversation CTAs | `.hud-btn-gold` (Start talking, End & review, Finish & review, Practise again) |
| Secondary         | `.hud-btn-ghost`                                                               |
| Destructive       | Mono text with ember hover; full delete confirm via `window.confirm`           |
| Inputs            | `.hud-input`; focus = cyan border + ring                                       |
| Selects           | Light option backgrounds (in `globals.css`)                                    |
| Loading           | `Loader2` spinner in buttons; `.hud-skeleton` for page loads                   |
| Confirmations     | Native `window.confirm` for ending with turns, deleting session                |
| Empty states      | Short calm sentence + ArcReactor motif (Progress, error panels)                |

## Accessibility & Responsiveness

- Semantic landmarks: `header`, `main`, `nav`, `section`
- `aria-current="page"` on active nav, `aria-pressed` on toggles
- `sr-only` labels for icon-only controls (mic, send, dismiss)
- Decorative SVGs: `aria-hidden`, `pointer-events-none`
- Mobile-first: single column default; two-col at `sm`/`md`; mobile bottom nav only fixed element besides sticky header
- Visible focus styles: cyan focus rings via `.hud-input:focus` or Tailwind focus utilities
- Chat Telugu meanings: always `.telugu`; never uppercase/letter-space
- Reduced motion: never rely on animation alone to convey state (selected cards also change border/text/dot)

## Checklist for New UI

1. **Tokens only** — no raw hex (exceptions: `globals.css` gradient stops)
2. **Panels** — `.hud-panel`, `.hud-label` for eyebrows/meta, `.hud-btn-*`/`.hud-input` for controls
3. **Icons** — functional, small (14–18px) in cyan/gold/ember/signal; avoid padding icon tiles except mode/provider pickers and level badge
4. **Typography** — Orbitron for display headings/labels/buttons; Rajdhani ≥13px meta, ≥15px body; Telugu only in `.telugu` chat meanings
5. **Dividers** — cyan hairlines; stat grids use `gap-px bg-arc-400/10`
6. **Animations** — all respect reduced-motion block; no new continuous animations on text inputs or buttons
7. **Viewport** — works at 360px wide and ~626px tall without breaking chat layout; overlays never block clicks
8. **Reuse** — `ArcReactor`, `RadialGauge`, `MessageBubble`, `SessionSummaryBlock`, `SessionRatingBlock`, `SkillBar` instead of duplicating

## Motion Guidelines

- **Entrance**: `animate-fade-up` staggered (80ms, 120ms, 140ms delays)
- **Bars**: `animate-bar-grow` (horizontal), `animate-bar-rise` (vertical)
- **Live indicators**: `animate-pulse-dot` (1.8s), reactor core pulse (2.8s)
- **Hover/tap**: 0.2s transitions on buttons, panels, inputs
- **Never** animate text inputs continuously; no parallax; no auto-playing video

## Adding a New Screen

1. Create the component in the matching `src/features/<area>/components/` (or `src/shared/` for shell/primitives)
2. Use `AppShell` layout for app screens (provides sticky header + nav); docs routes use `DocsLayout`
3. Wrap content in `.hud-panel` sections with `animate-fade-up` + delay
4. Follow the screen anatomy patterns above
5. Use shared components (`ArcReactor`, `RadialGauge`, `SkillBar`, `MessageBubble`, `SessionSummaryBlock`, `SessionRatingBlock`)
6. Test at 360px wide and ~626px height
7. Verify reduced motion works
8. Update `docs/design-system.md` (and `AGENTS.md` rules if needed)

## Next Steps

<NextSteps>
  <NextStep href="/docs/modes/free-talk" title="Free Talk Mode" description="Open conversation mode details" />
  <NextStep href="/docs/providers/openai" title="OpenAI Provider" description="OpenAI configuration and models" />
</NextSteps>
