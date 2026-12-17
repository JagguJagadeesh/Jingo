"use client";

import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Info,
  Loader2,
  PlugZap,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { defaultAiConfig, providerOrder, providerPresets } from "@/shared/lib/ai/presets";
import { apiFetch } from "@/shared/lib/api-client";
import {
  clearAiConfig,
  loadAiConfig,
  normalizeConfig,
  saveAiConfig,
} from "@/shared/lib/client-config";
import type { AiConfig, ProviderId } from "@/shared/lib/types";

function errorText(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Something went wrong.";
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function SettingsScreen() {
  const [config, setConfig] = useState<AiConfig>(defaultAiConfig);
  const [loaded, setLoaded] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const testRequestRef = useRef(0);

  useEffect(() => {
    const stored = loadAiConfig();
    if (stored) setConfig(stored);
    setLoaded(true);
  }, []);

  const preset = providerPresets[config.provider];

  function clearTestResult() {
    testRequestRef.current += 1;
    setTesting(false);
    setTestResult(null);
  }

  function updateConfig(patch: Partial<AiConfig>) {
    setConfig((current) => ({ ...current, ...patch }));
    clearTestResult();
    setSaved(false);
    setError(null);
    setInfo(null);
  }

  function chooseProvider(provider: ProviderId) {
    if (provider === config.provider) return;
    const nextPreset = providerPresets[provider];
    setConfig({
      provider,
      model: nextPreset.models[0] ?? "",
      apiKey: "",
      baseUrl: nextPreset.baseUrl,
    });
    setShowKey(false);
    clearTestResult();
    setSaved(false);
    setError(null);
    setInfo(null);
  }

  function validate(): AiConfig | null {
    const normalized = normalizeConfig(config);
    if (!normalized.model) {
      setError("Choose or enter a model name.");
      return null;
    }
    if (!normalized.baseUrl) {
      setError("Enter the base URL for this provider.");
      return null;
    }
    if (!isValidHttpUrl(normalized.baseUrl)) {
      setError("Enter a valid base URL starting with http:// or https://.");
      return null;
    }
    if (preset.requiresKey && !normalized.apiKey) {
      setError(`Enter your ${preset.label} API key.`);
      return null;
    }
    return normalized;
  }

  async function testConnection() {
    const normalized = validate();
    if (!normalized) return;
    const requestId = testRequestRef.current + 1;
    testRequestRef.current = requestId;
    setTesting(true);
    setError(null);
    setInfo(null);
    setTestResult(null);
    try {
      const data = await apiFetch<{ ok: boolean; message: string }>("/api/ai/test", {
        method: "POST",
        body: JSON.stringify({ aiConfig: normalized }),
      });
      if (testRequestRef.current === requestId) {
        setTestResult({ ok: Boolean(data.ok), message: data.message || "Connected successfully." });
      }
    } catch (caught) {
      if (testRequestRef.current === requestId) {
        setTestResult({ ok: false, message: errorText(caught) });
      }
    } finally {
      if (testRequestRef.current === requestId) {
        setTesting(false);
      }
    }
  }

  function handleSave() {
    const normalized = validate();
    if (!normalized) return;
    if (!saveAiConfig(normalized)) {
      setError("Could not save settings in this browser. Check that local storage is available.");
      return;
    }
    clearTestResult();
    setConfig(normalized);
    setSaved(true);
    setError(null);
    setInfo("Saved in this browser. You can start a conversation now.");
  }

  function forgetSettings() {
    if (!window.confirm("Remove the saved AI settings from this browser?")) return;
    if (!clearAiConfig()) {
      setError("Could not remove saved settings from this browser.");
      return;
    }
    clearTestResult();
    setConfig(defaultAiConfig);
    setShowKey(false);
    setSaved(false);
    setError(null);
    setInfo("Saved settings were removed from this browser.");
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="hud-skeleton h-20 w-2/3" />
        <div className="hud-skeleton h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="animate-fade-up">
        <p className="hud-label flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-arc-400 shadow-[0_0_8px_#2ed7ff] animate-pulse-dot" />
          System Config {/* AI Uplink */}
        </p>
        <h1 className="mt-2.5 font-display text-2xl font-bold tracking-wide text-ink-50 sm:text-3xl">
          AI <span className="text-arc-300 text-glow-arc">settings</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-300">
          Connect the model you want to practise with. Any major provider or an OpenAI-compatible
          endpoint works — you stay in control of the key and the cost.
        </p>
      </header>

      <section className="hud-panel animate-fade-up p-5 [animation-delay:80ms] sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-arc-200">
              <span className="text-arc-400/70">{/* */}</span>
              Provider
            </h2>
            <p className="mt-1 text-[13px] text-ink-300">{preset.description}</p>
          </div>
          {saved ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-signal-400/40 bg-signal-400/10 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-signal-300">
              <Check className="h-3 w-3" />
              Saved
            </span>
          ) : null}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {providerOrder.map((providerId, index) => {
            const item = providerPresets[providerId];
            const selected = config.provider === providerId;
            return (
              <button
                key={providerId}
                type="button"
                onClick={() => chooseProvider(providerId)}
                aria-pressed={selected}
                className={`group flex items-start gap-3 rounded-md border p-3 text-left transition-all duration-300 ${
                  selected
                    ? "border-arc-400/70 bg-arc-400/[0.08] shadow-[0_0_26px_-12px_rgba(46,215,255,0.75)]"
                    : "border-arc-400/12 bg-abyss/40 hover:border-arc-400/40 hover:bg-arc-400/[0.04]"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border font-mono text-[8px] transition-all ${
                    selected
                      ? "border-arc-300 bg-arc-400/20 text-arc-100 shadow-[0_0_12px_-2px_rgba(46,215,255,0.8)]"
                      : "border-arc-400/25 text-ink-400 group-hover:text-arc-300"
                  }`}
                  aria-hidden
                >
                  {selected ? <Check className="h-3 w-3" /> : String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span
                    className={`block font-display text-[10px] font-semibold uppercase tracking-[0.14em] ${
                      selected ? "text-arc-100" : "text-ink-100"
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-ink-400">
                    {providerId === "ollama"
                      ? "Runs locally, no key needed."
                      : providerId === "custom"
                        ? "Your own base URL."
                        : item.keyHint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="model"
              className="hud-label block text-[9px] tracking-[0.18em] text-ink-300"
            >
              Model
            </label>
            <input
              id="model"
              type="text"
              list="model-suggestions"
              value={config.model}
              onChange={(event) => updateConfig({ model: event.target.value })}
              placeholder={
                config.provider === "custom"
                  ? "For example: llama-3.1-8b-instant"
                  : "Enter a model name"
              }
              autoComplete="off"
              spellCheck={false}
              className="hud-input mt-2 font-mono"
            />
            <datalist id="model-suggestions">
              {preset.models.map((model) => (
                <option key={model} value={model} />
              ))}
            </datalist>
            {preset.models.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-500">
                  Examples:
                </span>
                {preset.models.map((model) => (
                  <button
                    key={model}
                    type="button"
                    onClick={() => updateConfig({ model })}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-all ${
                      config.model === model
                        ? "border-arc-400/60 bg-arc-400/12 text-arc-200"
                        : "border-arc-400/15 bg-abyss/50 text-ink-300 hover:border-arc-400/45 hover:text-arc-100"
                    }`}
                  >
                    {model}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-ink-400">
                Type the exact model name your endpoint expects. Model names change often; your
                provider&apos;s dashboard has the current list.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="api-key"
              className="hud-label block text-[9px] tracking-[0.18em] text-ink-300"
            >
              API key {preset.requiresKey ? "" : "(optional)"}
            </label>
            <div className="relative mt-2">
              <input
                id="api-key"
                type={showKey ? "text" : "password"}
                value={config.apiKey}
                onChange={(event) => updateConfig({ apiKey: event.target.value })}
                placeholder={
                  preset.requiresKey
                    ? `Paste your ${preset.label} API key`
                    : config.provider === "ollama"
                      ? "No key needed for local Ollama"
                      : "Optional — leave empty if not needed"
                }
                autoComplete="off"
                spellCheck={false}
                className="hud-input pr-11 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey((value) => !value)}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-ink-400 transition-all hover:bg-arc-400/10 hover:text-arc-200"
                aria-label={showKey ? "Hide API key" : "Show API key"}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-400">{preset.keyHint}</p>
          </div>

          <div>
            <label
              htmlFor="base-url"
              className="hud-label block text-[9px] tracking-[0.18em] text-ink-300"
            >
              Base URL
            </label>
            <input
              id="base-url"
              type="url"
              value={config.baseUrl ?? ""}
              onChange={(event) => updateConfig({ baseUrl: event.target.value })}
              placeholder="https://api.example.com/v1"
              autoComplete="off"
              spellCheck={false}
              className="hud-input mt-2 font-mono"
            />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-400">
              Pre-filled for the selected provider. Change it only if you use a proxy, gateway, or
              local server.
            </p>
          </div>
        </div>

        {error ? (
          <div className="hud-callout hud-callout-ember mt-5" role="alert">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        {info ? (
          <div className="hud-callout hud-callout-arc mt-5" role="status">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{info}</p>
          </div>
        ) : null}

        {testResult ? (
          <div
            className={`hud-callout mt-5 ${testResult.ok ? "hud-callout-signal" : "hud-callout-ember"}`}
            role={testResult.ok ? "status" : "alert"}
          >
            {testResult.ok ? (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <div>
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.14em]">
                {testResult.ok ? "Connection works" : "Connection failed"}
              </p>
              <p className="mt-0.5">{testResult.message}</p>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-arc-400/10 pt-5">
          <button type="button" onClick={handleSave} className="hud-btn-primary px-4 py-2.5">
            <Save className="h-3.5 w-3.5" />
            Save settings
          </button>
          <button
            type="button"
            onClick={() => void testConnection()}
            disabled={testing}
            className="hud-btn-ghost px-4 py-2.5"
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlugZap className="h-4 w-4" />
            )}
            {testing ? "Testing…" : "Test connection"}
          </button>
          <button
            type="button"
            onClick={forgetSettings}
            className="inline-flex items-center gap-1.5 rounded px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-400 transition-colors hover:text-ember-300 sm:ml-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove saved settings
          </button>
        </div>
      </section>

      <section className="hud-panel hud-panel-quiet animate-fade-up p-5 [animation-delay:140ms] sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-arc-200">
          <ShieldCheck className="h-4 w-4 text-signal-400 drop-shadow-[0_0_6px_rgba(60,245,170,0.6)]" />
          How your key is handled
        </h2>
        <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-ink-300">
          <li className="flex items-start gap-2.5">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-arc-400 shadow-[0_0_6px_#2ed7ff]" />
            The key is saved only in this browser&apos;s local storage on this device.
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-arc-400 shadow-[0_0_6px_#2ed7ff]" />
            It is sent with each AI request to the local Jingo server, which forwards it to your
            provider and does not save or log it.
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-arc-400 shadow-[0_0_6px_#2ed7ff]" />
            <span>
              Your conversations, corrections and progress are saved in the local{" "}
              <code className="rounded border border-arc-400/15 bg-abyss/70 px-1.5 py-0.5 font-mono text-[11px] text-arc-200">
                data/jingo.db
              </code>{" "}
              file on this computer.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-arc-400 shadow-[0_0_6px_#2ed7ff]" />
            Use &ldquo;Remove saved settings&rdquo; before leaving a shared computer.
          </li>
        </ul>
      </section>
    </div>
  );
}
