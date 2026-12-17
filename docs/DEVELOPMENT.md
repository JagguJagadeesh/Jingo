# Jingo — Development Guide

## Requirements and setup

- **Node.js 24 or newer** (uses built-in `node:sqlite`; older Node versions fail at import time).
- pnpm (lockfile is `pnpm-lock.yaml`; `packageManager` is pinned in `package.json`).

```bash
pnpm install
pnpm dev           # http://localhost:3000
```

Production check:

```bash
pnpm typecheck
pnpm build
pnpm start
```

Scripts (from `package.json`): `dev` (`next dev`), `build` (`next build`), `start` (`next start`), `typecheck` (`tsc --noEmit`). There is no test runner or linter configured — `typecheck`, `build`, and the manual/mock end-to-end check below are the verification steps.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `JINGO_DB_PATH` | `data/jingo.db` (relative to `process.cwd()`) | SQLite database file. Parent directories are created automatically. `MAATALU_DB_PATH` is still accepted as a legacy fallback. |

AI settings are **not** environment variables — they live in the browser's `localStorage` (`jingo.aiConfig.v1`) and are configured through the Settings screen. The server never reads AI keys from env or files.

## Local data and resetting

- DB files live in `data/` and are gitignored (`data/*.db`, `data/*.db-*`). WAL mode creates `-shm` and `-wal` sidecars; they are ignored too.
- To reset all data: stop any running server, then delete `data/jingo.db`, `data/jingo.db-shm`, `data/jingo.db-wal` (PowerShell: `Remove-Item .\data\jingo.db* -Force`). The schema is created on next DB access.
- To clear only the browser AI settings, remove `jingo.aiConfig.v1` from `localStorage` (or use "Remove saved settings" in Settings).
- To clear voice preference, remove `jingo.voice.v1` from `localStorage`.
- The database stores everything user-created; never commit it.

## Testing without a real API key (mock provider)

The app supports a `custom` OpenAI-compatible provider with an **empty key**, so you can exercise every flow against a local mock. Keep the mock script **outside the repo** (for example in your temp directory) and clean it up afterwards.

### 1. Mock OpenAI-compatible server

Save as `mock-ai.mjs` in a temp directory and run `node mock-ai.mjs`:

```js
import http from "node:http";

const PORT = 4010;

function replyFor(system, user) {
  if (system.includes("connection test")) {
    return { ok: true, message: "Mock connection OK." };
  }
  if (system.includes("Give one short, encouraging hint")) {
    return { hintTelugu: "Hint: try saying one thing you usually do in the morning." };
  }
  if (system.includes("evaluating a short English conversation")) {
    return {
      summary: "The learner talked about a busy day at the office.",
      strengths: ["Kept the conversation going", "Used clear everyday words"],
      focusAreas: ["Use past tense for yesterday's events", "Add articles before nouns"],
      rating: {
        grammar: 3,
        vocabulary: 3,
        fluency: 4,
        task: 4,
        estimatedLevel: "A2",
        comment: "Good effort! Keep practising past tense and articles.",
      },
    };
  }
  if (system.includes("about to start a new conversation")) {
    return {
      reply: "Hi! How was your day today?",
      suggestedReplies: ["It was a good day.", "I was busy at work."],
    };
  }
  // Default: one conversation turn.
  return {
    reply: "That sounds like a busy day! What did you do at the office?",
    correction: {
      original: "I go to office yesterday",
      corrected: "I went to the office yesterday",
      explanationTelugu: "Use 'went' for the past and say 'the office'.",
      category: "tense",
    },
    hintTelugu: null,
    newWords: [
      { term: "commute", meaningTelugu: "ప్రయాణం చేయడం", example: "I commute by bus every day." },
    ],
    suggestedReplies: ["I had a meeting with my team.", "I finished some reports."],
  };
}

http
  .createServer((req, res) => {
    if (req.method !== "POST" || !req.url?.endsWith("/chat/completions")) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "Not found" } }));
      return;
    }
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      const body = JSON.parse(raw || "{}");
      if (body.model === "bad-key") {
        // Simulates a leaky provider error to test redaction.
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            error: { message: `Incorrect API key provided: ${req.headers.authorization ?? "none"}` },
          }),
        );
        return;
      }
      const system = body.messages?.find((m) => m.role === "system")?.content ?? "";
      const user = body.messages?.find((m) => m.role === "user")?.content ?? "";
      const content = JSON.stringify(replyFor(system, user));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content } }] }));
    });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`Mock AI on http://127.0.0.1:${PORT}/v1`));
```

The mock relies on these system-prompt phrases from `src/lib/ai/prompts.ts`: `"connection test"`, `"Give one short, encouraging hint"`, `"evaluating a short English conversation"`, and `"about to start a new conversation"`. If you change those prompts, update the mock's detection order (test → hint → summary → opening → turn). The default turn response hard-codes one correction/new word, which is fine for UI checks.

### 2. Configure the app to use it

In **Settings** choose **Custom OpenAI-compatible**, set:

- Model: `mock-model` (or `bad-key` to test the 401 error and redaction)
- Base URL: `http://127.0.0.1:4010/v1`
- API key: leave empty

Or set localStorage directly in the browser console and reload:

```js
localStorage.setItem(
  "jingo.aiConfig.v1",
  JSON.stringify({ provider: "custom", model: "mock-model", apiKey: "", baseUrl: "http://127.0.0.1:4010/v1" }),
);
```

### 3. End-to-end checklist

Run the app (`pnpm dev` or `pnpm build && pnpm start`) with the mock server running, then verify:

1. **Settings** — Test connection shows success; Save shows the saved note; reviewing that the key field persists only in `localStorage`, and "Remove saved settings" clears it.
2. **Talk setup** — Mode cards switch topics/notes (Free talk, Roleplay with scenario select, Guided topic with topic select, Smart practice); switching modes preserves each mode's choice; level control works; Start talking opens chat. With no saved/usable config, the warning callout and blocked start are shown. In the Network panel or mock logs, check the opening request carries the right mode prompt for each of the four modes (adaptive includes learner history when available).
3. **Talk chat** — Send "I go to office yesterday": optimistic bubble appears, then coach reply with correction callout (struck original, corrected, English explanation), new-word callout (word + Telugu meaning), and suggestion buttons. Console has no errors. Page does not scroll at ~626px window height; messages scroll inside the card. Repeat a turn for roleplay/guided/adaptive to confirm replies stay in character / on topic / reuse focus words; hints and UI copy are English.
4. **Hint** — Standalone English hint callout appears from `/api/chat/hint`; dismiss works; it clears after the next turn.
5. **End & review** — Confirm, summary shows fallback/AI review, stats (time, turns, corrections), skill bars, English coach comment, actions; "Read transcript" opens `/sessions/[id]`.
6. **Progress** — Stat strip, level estimate, accuracy, 14-day chart, mistakes, word bank, recent conversations all render from real data; Export backup downloads JSON with no `apiKey`/`aiConfig`; no console errors.
7. **Session detail** — Review and transcript render with the shared review components; deleting removes the session and returns to Progress while vocabulary remains.
8. **Empty state** — With a fresh DB, Progress shows the "start with one conversation" card and export is disabled.
9. **Error cases** — Use a wrong base URL (unreachable) or model `bad-key` and confirm the error callout shows a friendly, redacted message; a failed turn is not persisted and the draft is restored.
10. **Fallback review** — End a session with the mock stopped (or an invalid endpoint) and confirm a simple recap is saved with `rating: null` and a warning message.
11. **Voice** — Test mic button (permission flow), auto-speak toggle, per-message listen button, voice selector dropdown. On iOS Safari, verify the "tap then speak immediately" flow.
12. **Reduced motion** — Enable "Reduce motion" in OS settings; verify scanlines hidden, animations collapsed, focus states still visible.

### 4. Cleanup

- Stop the dev/prod server and mock server. On Windows, find listeners on ports 3000/4010 with `Get-NetTCPConnection -LocalPort 3000,4010 -State Listen` and stop them (`taskkill /PID <pid> /T /F`).
- Delete test data: `Remove-Item .\data\jingo.db* -Force` (keep the empty `data/` directory or let the app recreate it).
- Remove the mock script from your temp directory.
- In the browser tab you used, clear `jingo.aiConfig.v1` and `jingo.voice.v1` from `localStorage`.
- If you built for testing, remember `.next/` is ignored; no need to delete it, but rebuild after changes.

## Browser and speech notes

- Voice input uses `SpeechRecognition`/`webkitSpeechRecognition`; synthesis uses `speechSynthesis`. Chrome and Edge have the best support.
- On non-iOS browsers `useSpeechRecognition` requests `getUserMedia({ audio: true })` before starting recognition, so blocked permission, missing/busy microphones and insecure origins produce specific messages (site-settings steps, no device, busy, use localhost/HTTPS). iOS Safari skips the preflight because it needs the tap gesture to go straight to `recognition.start()`. Problems with mic access show a "Try mic again" action, and "Type instead" focuses the composer.
- Speech recognition may need network access in Chrome/Edge. Transient `network` errors are retried twice with short backoff (350 ms, 900 ms). If a session ends on its own while the user is still listening, it restarts with a guard against tight loops.
- Where the browser supports on-device recognition (`SpeechRecognition.available`/`install`), a network error offers "Use offline voice", which installs the `en-IN` language pack and runs recognition with `processLocally = true`. When the offline pack is available, recognition prefers it.
- Mic input appends the final transcript to the draft without auto-sending. Tapping the mic button to stop lets the browser finish the current phrase and delivers any final result; sending, ending, starting a new session, or unmounting cancels recognition cleanly. Final chunks are accumulated (not overwritten) and flushed on stop/end.
- `useSpeechSynthesis` stores the chosen voice in `localStorage["jingo.voice.v1"]` (non-sensitive; the AI key remains only under `jingo.aiConfig.v1`). "Auto (system)" clears that preference and uses the browser's `en-IN` voice. Speaking again cancels the previous utterance and waits briefly before queuing the new one. The Listen button on each coach message reflects the active utterance and can stop it (auto-speak is independent).
- `apiFetch()` aborts requests after 90s (the server's provider timeout is 60s) and maps timeout/network failures to friendly `ApiError` messages.
- There is no streaming; AI responses arrive in a single response. Typical test runs use short mock responses.

## Common recipes

### Add or change a provider

1. Add the id to `ProviderId` in `src/lib/types.ts`.
2. Add it to `providerIds` in `src/lib/ai/schemas.ts` and `validProviders` in `src/lib/client-config.ts`.
3. Add a preset in `src/lib/ai/presets.ts` (`providerOrder` too).
4. If the wire format isn't OpenAI-compatible, add an adapter in `src/lib/ai/providers.ts` and route to it in `generateJson`.

### Change structured AI output

1. Update the JSON instructions in `src/lib/ai/prompts.ts` (and the schema shape text) to match.
2. Update the Zod schema in `src/lib/ai/schemas.ts` and mapping in `src/lib/ai/coach.ts`.
3. Update types in `src/lib/types.ts` and any DB columns/JSON mapping in `src/lib/db.ts` if it is persisted.
4. Update UI consumers and `docs/API.md`, `docs/ARCHITECTURE.md`, plus the mock script.

### Add a route

Create `src/app/api/<path>/route.ts`, validate with Zod, call `handleRouteError` in `catch`, export `dynamic = "force-dynamic"` if it touches SQLite, and add it to the table in `docs/API.md`. Never log request bodies.

### Change the design tokens or shared styles

Edit `@theme` / base layers in `src/app/globals.css` first, then grep components for the old token/class. Update `docs/DESIGN.md`. Keep the unslop rules in `AGENTS.md`.

### Modify progress calculations

Edit `src/lib/progress.ts` (`getProgressData`, `getFocusContext`). All formulas are deterministic — no AI involved. Update `docs/ARCHITECTURE.md` and `docs/API.md` (ProgressData shape) when changing outputs.

### Add a new practice mode

1. Add to `Mode` type in `src/lib/types.ts`.
2. Add label/description/icon in `src/lib/ai/presets.ts` (`modeLabels`, `modeOptions` in talk-screen).
3. Add canned opening in `src/app/api/sessions/route.ts` (`defaultOpening`).
4. Add mode guidance in `src/lib/ai/prompts.ts` (`modeGuidance`, `openingGuidance`).
5. Add topic list if needed (`roleplayTopics`, `guidedTopics`).
6. Update `topicForMode` in `presets.ts`.
7. Update UI in `talk-screen.tsx` (mode cards, topic select).
8. Update docs.

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `Cannot find module 'node:sqlite'` or SQLite errors | Node is older than 24. Upgrade Node. |
| `EADDRINUSE` on port 3000 | An old server is still listening. Stop it (`Get-NetTCPConnection -LocalPort 3000 -State Listen`) or use another port (`pnpm dev -- -p 3001`). |
| AI calls return "Could not reach the AI provider" | Wrong base URL, provider down, or (for Ollama/custom) nothing listening at that URL. Mock server must be running for `http://127.0.0.1:4010/v1`. |
| "The AI provider rejected the API key" | Key was rejected (or you used the mock's `bad-key` model). Re-check the key in Settings. |
| "The AI returned an unexpected response shape" | Model didn't follow JSON instructions twice; try a stronger model or check prompt/schema alignment. |
| Voice buttons disabled | Browser lacks the Web Speech API (use Chrome/Edge) or mic permission was denied. |
| `next dev` modifies `AGENTS.md` | Expected: it re-adds the two Next.js blocks at the bottom. Keep them and commit the file. |
| Stale UI after changes | Restart the dev server, or rebuild before `npm start`. Only one server can bind port 3000. |
| TypeScript errors about `context.params` | Next 16 route params are promises: `const { id } = await context.params`. |
| Database locked / busy | WAL mode handles concurrency, but only one process should write. Stop other servers. |
| `localStorage` migration not working | Clear `maatalu.aiConfig.v1` and `maatalu.voice.v1` manually, reload. |

## Git notes

- Everything except `node_modules/`, `.next/`, `out/`, DB files, build info, `.env*`, and logs is tracked (see `.gitignore`).
- `next-env.d.ts` is generated by Next and is intentionally tracked; `tsconfig.json` includes `.next/dev/types/**/*.ts`.
- Before committing: `pnpm typecheck`, `pnpm build`, make sure no test DB or temp files are staged, and update docs when behaviour/contracts/design change.

## Verification before committing

1. `pnpm typecheck` and `pnpm build` both pass.
2. For UI or flow changes, run the mock-provider end-to-end check above and check the browser console is clean.
3. For visual changes, inspect Talk setup/chat/summary, Settings, Progress, and session detail at desktop and narrow widths; keep test data out of the repo.
4. Clean up: stop dev/prod and mock servers, delete `data/jingo.db*` test data and remove any test AI config from `localStorage`.