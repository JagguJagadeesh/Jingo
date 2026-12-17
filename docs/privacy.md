---

title: "Privacy & Security"
description: "Data handling, key safety, threat model"
---

# Privacy & Security

## Data Handling

| Data                 | Where It Lives                               | Who Can Access       |
| -------------------- | -------------------------------------------- | -------------------- |
| **AI Configuration** | Browser `localStorage` (`jingo.aiConfig.v1`) | Only your browser    |
| **Conversations**    | Local SQLite (`data/jingo.db`)               | Only your machine    |
| **Vocabulary**       | Local SQLite (`data/jingo.db`)               | Only your machine    |
| **Voice Preference** | Browser `localStorage` (`jingo.voice.v1`)    | Only your browser    |
| **Exported Backups** | Downloaded JSON file                         | You control the file |

## Key Safety

### API Key (`jingo.aiConfig.v1`)

- **Never** sent to any server except your local Next.js instance
- **Never** written to SQLite, logs, files, or backups
- **Never** included in exports
- **Sent per request** to local server → forwarded to provider → discarded
- **Redacted** from provider error messages before display
- **Removable** instantly via "Remove saved settings" in Settings

### Voice Preference (`jingo.voice.v1`)

- Non-sensitive (just voice name + lang)
- Used only for browser speech synthesis
- Cleared by selecting "Auto (system)"

## Threat Model

### What We Protect Against

| Threat               | Mitigation                                                                     |
| -------------------- | ------------------------------------------------------------------------------ |
| Key leakage in logs  | Server never logs request bodies/headers; `redact()` scrubs keys from errors   |
| Key in database      | Keys never touch SQLite; only session data stored                              |
| Key in backups       | Exports explicitly exclude `aiConfig`                                          |
| Network interception | Localhost only; use HTTPS tunnel if exposing remotely                          |
| Cross-site access    | No cookies or auth tokens, no third-party scripts, API routes accept JSON only |

### What We Don't Protect Against

| Threat                    | Reason                                                       |
| ------------------------- | ------------------------------------------------------------ |
| Malware on your machine   | Local-first apps can't defend against compromised host       |
| Browser vulnerabilities   | Web Speech API may use cloud recognition (browser behaviour) |
| Physical access to device | LocalStorage and SQLite are unencrypted                      |
| You sharing exports       | JSON backups contain all conversations (but no keys)         |

## Speech Privacy

### Speech Recognition (Microphone)

- Uses browser **Web Speech API**
- **Chrome/Edge**: May use cloud recognition service (Google/Microsoft) — this is browser behaviour, not Jingo's
- **Offline voice**: When available, runs locally with `processLocally = true` (requires language pack)
- **iOS Safari**: Requires user gesture per session; no preflight permission check

### Speech Synthesis (Text-to-Speech)

- Uses browser `speechSynthesis`
- Voices are local to browser/OS
- No network requests for synthesis

## Database Security

- **File**: `data/jingo.db` (SQLite)
- **Mode**: WAL (`journal_mode = WAL`)
- **Encryption**: None (local file)
- **Access**: Single process via `globalThis` singleton
- **Backup**: `GET /api/export` → JSON (no keys)

## Network Exposure

**⚠️ Do not expose this server to the public internet** without:

1. Adding authentication (e.g., Basic Auth, OAuth, session cookies)
2. Using HTTPS with valid certificates
3. Storing secrets in environment variables (not localStorage)
4. Implementing rate limiting and abuse protection
5. Adding audit logging

## Compliance Notes

- **GDPR**: No personal data collected; user controls all data locally
- **CCPA**: No sale of data; no third-party sharing
- **HIPAA**: Not designed for PHI; don't use for medical conversations

## Best Practices for Users

1. **Use "Remove saved settings"** before leaving a shared computer
2. **Clear browser data** if concerned about localStorage persistence
3. **Delete `data/jingo.db*`** to wipe all conversations
4. **Use Ollama** for fully offline, no-network AI
5. **Monitor exports** — JSON files contain full transcripts

## Next Steps

<NextSteps>
  <NextStep href="/docs/quickstart" title="Quick Start" description="Get running in 5 minutes" />
  <NextStep href="/docs/configuration" title="Configuration" description="Environment variables, database, AI settings" />
</NextSteps>
