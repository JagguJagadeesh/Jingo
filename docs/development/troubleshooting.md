---

title: "Troubleshooting"
description: "Common issues and solutions"
---

# Troubleshooting

## Quick Fixes

| Symptom                                           | Likely Cause / Fix                                                                                 |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `Cannot find module 'node:sqlite'`                | Node is older than 24. Upgrade Node.js.                                                            |
| `EADDRINUSE` on port 3000                         | Old server still listening. Stop it or use another port: `pnpm dev -- -p 3001`                     |
| AI calls return "Could not reach the AI provider" | Wrong base URL, provider down, or (for Ollama/custom) nothing listening at that URL                |
| "The AI provider rejected the API key"            | Key was rejected (or you used mock's `bad-key` model). Re-check key in Settings.                   |
| "The AI returned an unexpected response shape"    | Model didn't follow JSON instructions twice; try a stronger model or check prompt/schema alignment |
| Voice buttons disabled                            | Browser lacks Web Speech API (use Chrome/Edge) or mic permission denied                            |
| `next dev` modifies `AGENTS.md`                   | Expected: it re-adds Next.js blocks at bottom. Keep them and commit.                               |
| Stale UI after changes                            | Restart dev server, or rebuild before `pnpm start`. Only one server can bind port 3000.            |
| TypeScript errors about `context.params`          | Next 16 route params are promises: `const { id } = await context.params`                           |
| Database locked / busy                            | WAL mode handles concurrency, but only one process should write. Stop other servers.               |
| `localStorage` migration not working              | Clear `maatalu.aiConfig.v1` and `maatalu.voice.v1` manually, reload.                               |

## AI Provider Issues

### OpenAI / OpenRouter / Custom

- **401 Unauthorized**: Check API key, billing status, key permissions
- **429 Rate Limited**: Wait, check usage dashboard, consider upgrading plan
- **404 Model Not Found**: Use exact model name from provider dashboard
- **Timeout**: Try faster model (e.g., `gpt-4o-mini`), check network

### Anthropic

- **401**: Verify key at console.anthropic.com, check organization access
- **Rate Limits**: Check [Anthropic limits](https://docs.anthropic.com/en/api/rate-limits)

### Gemini

- **401**: Verify key at aistudio.google.com, check API enabled
- **Quota**: Check [Google AI quota](https://ai.google.dev/pricing)

### Ollama

- **Connection Refused**: Run `ollama serve`, check port 11434
- **Model Not Found**: Run `ollama pull <model-name>`
- **Slow**: Use smaller model, ensure sufficient RAM (8GB+ for 7B)

## Voice Issues

| Issue                                | Fix                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| Mic not working                      | Allow microphone in browser site settings (lock icon in address bar)                        |
| "Voice works best in Chrome or Edge" | Use Chrome/Edge; Firefox/Safari have limited support                                        |
| iOS Safari: mic doesn't start        | Tap mic button, then speak **immediately** — iOS requires gesture per session               |
| Offline voice not available          | Browser must support `SpeechRecognition.available`/`install`; install `en-IN` language pack |
| Speech synthesis not speaking        | Check `speechSynthesis` support; try different voice in Voice Selector                      |

## Database Issues

| Issue                       | Fix                                                                  |
| --------------------------- | -------------------------------------------------------------------- |
| Schema errors               | Delete `data/jingo.db*` and restart — schema recreates automatically |
| Migration from `maatalu.db` | App handles automatically on first run; if stuck, rename manually    |
| Corrupted DB                | Delete `data/jingo.db*`, restart                                     |

## Build & TypeScript

| Issue                  | Fix                                                           |
| ---------------------- | ------------------------------------------------------------- |
| `pnpm typecheck` fails | Fix reported errors; common: missing imports, type mismatches |
| `pnpm build` fails     | Check for missing dependencies, circular imports, large files |
| `.next` cache issues   | Delete `.next` folder, rebuild                                |

## Performance

| Issue             | Fix                                                       |
| ----------------- | --------------------------------------------------------- |
| Slow AI responses | Use faster model, check network, try mock for development |
| Large DB          | Export backup, delete old sessions, re-import if needed   |
| Memory usage      | Restart dev server periodically during long sessions      |

## Next Steps

<NextSteps>
  <NextStep href="/docs/privacy" title="Privacy & Security" description="Data handling, key safety, threat model" />
  <NextStep href="/docs/quickstart" title="Quick Start" description="Get running in 5 minutes" />
</NextSteps>
