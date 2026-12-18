---

title: "Testing & Mock AI"
description: "End-to-end verification with mock provider"
---

# Testing & Mock AI

The app supports a `custom` OpenAI-compatible provider with an **empty key**, so you can exercise every flow against a local mock. Keep the mock script **outside the repo** (for example in your temp directory) and clean it up afterwards.

## Mock OpenAI-Compatible Server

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
            error: {
              message: `Incorrect API key provided: ${req.headers.authorization ?? "none"}`,
            },
          })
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

<Callout type="arc" title="Prompt Coupling">
The mock relies on these system-prompt phrases from `src/shared/lib/ai/prompts.ts`: `"connection test"`, `"Give one short, encouraging hint"`, `"evaluating a short English conversation"`, and `"about to start a new conversation"`. If you change those prompts, update the mock's detection order (test → hint → summary → opening → turn). The default turn response hard-codes one correction/new word, which is fine for UI checks.
</Callout>

## Configure the App

In **Settings** choose **Custom OpenAI-compatible**, set:

- Model: `mock-model` (or `bad-key` to test the 401 error and redaction)
- Base URL: `http://127.0.0.1:4010/v1`
- API key: leave empty

Or set localStorage directly in the browser console and reload:

```js
localStorage.setItem(
  "jingo.aiConfig.v1",
  JSON.stringify({
    provider: "custom",
    model: "mock-model",
    apiKey: "",
    baseUrl: "http://127.0.0.1:4010/v1",
  })
);
```

## End-to-End Checklist

Run the app (`pnpm dev` or `pnpm build && pnpm start`) with the mock server running, then verify:

1. **Settings** — Test connection shows success; Save shows the saved note; the key field persists only in `localStorage`; "Remove saved settings" clears it.
2. **Talk setup** — Mode cards switch topics/notes (Free talk, Roleplay with scenario select, Guided topic with topic select, Smart practice); switching modes preserves each mode's choice; level control works; Start talking opens chat. With no saved/usable config, the warning callout and blocked start are shown. In the Network panel or mock logs, check the opening request carries the right mode prompt for each of the four modes (adaptive includes learner history when available).
3. **Talk chat** — Send "I go to office yesterday": optimistic bubble appears, then coach reply with correction callout (struck original, corrected, English explanation), new-word callout (word + Telugu meaning), and suggestion buttons. Console has no errors. Page does not scroll at ~626px window height; messages scroll inside the card. Repeat a turn for roleplay/guided/adaptive to confirm replies stay in character / on topic / reuse focus words; hints and UI copy are English.
4. **Hint** — Standalone English hint callout appears from `/api/chat/hint`; dismiss works; it clears after the next turn.
5. **End & review** — Confirm; summary shows fallback/AI review, stats (time, turns, corrections), skill bars, English coach comment, actions; "Read transcript" opens `/sessions/[id]`.
6. **Progress** — Stat strip, level estimate, accuracy, 14-day chart, mistakes, word bank, recent conversations all render from real data; Export backup downloads JSON with no `apiKey`/`aiConfig`; no console errors.
7. **Session detail** — Review and transcript render with the shared review components; deleting removes the session and returns to Progress while vocabulary remains.
8. **Empty state** — With a fresh DB, Progress shows the "start with one conversation" card and export is disabled.
9. **Error cases** — Use a wrong base URL (unreachable) or model `bad-key` and confirm the error callout shows a friendly, redacted message; a failed turn is not persisted and the draft is restored.
10. **Fallback review** — End a session with the mock stopped (or an invalid endpoint) and confirm a simple recap is saved with `rating: null` and a warning message.
11. **Voice** — Test mic button (permission flow), auto-speak toggle, per-message listen button, voice selector dropdown. On iOS Safari, verify the "tap then speak immediately" flow.
12. **Reduced motion** — Enable "Reduce motion" in OS settings; verify animations/transitions collapsed, focus states still visible.

## Cleanup

- Stop the dev/prod server and mock server. On Windows, find listeners on ports 3000/4010 with `Get-NetTCPConnection -LocalPort 3000,4010 -State Listen` and stop them (`taskkill /PID <pid> /T /F`).
- Delete test data: `Remove-Item .\data\jingo.db* -Force` (keep the empty `data/` directory or let the app recreate it).
- Remove the mock script from your temp directory.
- In the browser tab you used, clear `jingo.aiConfig.v1` and `jingo.voice.v1` from `localStorage`.
- If you built for testing, remember `.next/` is ignored; no need to delete it, but rebuild after changes.

## Next Steps

<NextSteps>
  <NextStep href="/docs/development/recipes" title="Common Recipes" description="Add providers, modes, routes, modify progress" />
  <NextStep href="/docs/development/troubleshooting" title="Troubleshooting" description="Common issues and solutions" />
</NextSteps>
