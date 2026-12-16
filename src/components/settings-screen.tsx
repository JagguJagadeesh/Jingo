"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Info,
  Loader2,
  PlugZap,
  Save,
  Trash2,
} from "lucide-react";

import { apiFetch } from "@/lib/api-client";
import { clearAiConfig, loadAiConfig, normalizeConfig, saveAiConfig } from "@/lib/client-config";
import { defaultAiConfig, providerOrder, providerPresets } from "@/lib/ai/presets";
import type { AiConfig, ProviderId } from "@/lib/types";

function errorText(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Something went wrong.";
}

const inputClass =
  "mt-1.5 w-full rounded-lg border border-cream-300 bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15";

export function SettingsScreen() {
  const [config, setConfig] = useState<AiConfig>(defaultAiConfig);
  const [loaded, setLoaded] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const stored = loadAiConfig();
    if (stored) setConfig(stored);
    setLoaded(true);
  }, []);

  const preset = providerPresets[config.provider];

  function updateConfig(patch: Partial<AiConfig>) {
    setConfig((current) => ({ ...current, ...patch }));
    setTestResult(null);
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
    setTestResult(null);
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
    if (preset.requiresKey && !normalized.apiKey) {
      setError(`Enter your ${preset.label} API key.`);
      return null;
    }
    return normalized;
  }

  async function testConnection() {
    const normalized = validate();
    if (!normalized) return;
    setTesting(true);
    setError(null);
    setInfo(null);
    setTestResult(null);
    try {
      const data = await apiFetch<{ ok: boolean; message: string }>("/api/ai/test", {
        method: "POST",
        body: JSON.stringify({ aiConfig: normalized }),
      });
      setTestResult({ ok: Boolean(data.ok), message: data.message || "Connected successfully." });
    } catch (caught) {
      setTestResult({ ok: false, message: errorText(caught) });
    } finally {
      setTesting(false);
    }
  }

  function handleSave() {
    const normalized = validate();
    if (!normalized) return;
    saveAiConfig(normalized);
    setConfig(normalized);
    setSaved(true);
    setTestResult(null);
    setError(null);
    setInfo("Saved in this browser. You can start a conversation now.");
  }

  function forgetSettings() {
    clearAiConfig();
    setConfig(defaultAiConfig);
    setShowKey(false);
    setTestResult(null);
    setSaved(false);
    setError(null);
    setInfo("Saved settings were removed from this browser.");
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="h-16 w-1/2 animate-pulse rounded-lg bg-cream-100" />
        <div className="h-96 animate-pulse rounded-xl bg-cream-100" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-7">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-ink-950">AI settings</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-600">
          Connect the model you want to practise with. Any major provider or an OpenAI-compatible endpoint works —
          you stay in control of the key and the cost.
        </p>
      </header>

      <section className="card p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink-950">Provider</h2>
            <p className="mt-0.5 text-[13px] text-ink-500">{preset.description}</p>
          </div>
          {saved ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
              <Check className="h-3.5 w-3.5" />
              Saved
            </span>
          ) : null}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {providerOrder.map((providerId) => {
            const item = providerPresets[providerId];
            const selected = config.provider === providerId;
            return (
              <button
                key={providerId}
                type="button"
                onClick={() => chooseProvider(providerId)}
                aria-pressed={selected}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  selected
                    ? "border-teal-700 bg-teal-50/60"
                    : "border-cream-200 bg-white hover:border-cream-300"
                }`}
              >
                <span
                  className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                    selected ? "border-teal-700" : "border-cream-400"
                  }`}
                  aria-hidden
                >
                  {selected ? <span className="h-1.5 w-1.5 rounded-full bg-teal-700" /> : null}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink-950">{item.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-500">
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
            <label htmlFor="model" className="block text-[13px] font-semibold text-ink-800">
              Model
            </label>
            <input
              id="model"
              type="text"
              list="model-suggestions"
              value={config.model}
              onChange={(event) => updateConfig({ model: event.target.value })}
              placeholder={
                config.provider === "custom" ? "For example: llama-3.1-8b-instant" : "Enter a model name"
              }
              autoComplete="off"
              spellCheck={false}
              className={`${inputClass} font-mono`}
            />
            <datalist id="model-suggestions">
              {preset.models.map((model) => (
                <option key={model} value={model} />
              ))}
            </datalist>
            {preset.models.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-ink-400">Examples:</span>
                {preset.models.map((model) => (
                  <button
                    key={model}
                    type="button"
                    onClick={() => updateConfig({ model })}
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                      config.model === model
                        ? "border-teal-600 bg-teal-50 text-teal-800"
                        : "border-cream-200 bg-white text-ink-600 hover:border-teal-600 hover:text-teal-800"
                    }`}
                  >
                    {model}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-ink-500">
                Type the exact model name your endpoint expects. Model names change often; your provider&apos;s
                dashboard has the current list.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="api-key" className="block text-[13px] font-semibold text-ink-800">
              API key {preset.requiresKey ? "" : "(optional)"}
            </label>
            <div className="relative">
              <input
                id="api-key"
                type={showKey ? "text" : "password"}
                value={config.apiKey}
                onChange={(event) => updateConfig({ apiKey: event.target.value })}
                placeholder={preset.requiresKey ? `Paste your ${preset.label} API key` : "No key needed for local Ollama"}
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowKey((value) => !value)}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-cream-100 hover:text-ink-800"
                aria-label={showKey ? "Hide API key" : "Show API key"}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-500">{preset.keyHint}</p>
          </div>

          <div>
            <label htmlFor="base-url" className="block text-[13px] font-semibold text-ink-800">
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
              className={`${inputClass} font-mono`}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-500">
              Pre-filled for the selected provider. Change it only if you use a proxy, gateway, or local server.
            </p>
          </div>
        </div>

        {error ? (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-coral-200 bg-coral-50/60 px-3 py-2 text-xs text-coral-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        {info ? (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2 text-xs text-teal-800">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{info}</p>
          </div>
        ) : null}

        {testResult ? (
          <div
            className={`mt-5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
              testResult.ok
                ? "border-teal-200 bg-teal-50/60 text-teal-800"
                : "border-coral-200 bg-coral-50/60 text-coral-700"
            }`}
          >
            {testResult.ok ? (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <div>
              <p className="font-semibold">{testResult.ok ? "Connection works" : "Connection failed"}</p>
              <p className="mt-0.5">{testResult.message}</p>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-cream-200 pt-5">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            <Save className="h-4 w-4" />
            Save settings
          </button>
          <button
            type="button"
            onClick={() => void testConnection()}
            disabled={testing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cream-300 bg-white px-4 py-2.5 text-sm font-medium text-ink-800 transition-colors hover:border-teal-600 hover:text-teal-900 disabled:opacity-60"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
            {testing ? "Testing…" : "Test connection"}
          </button>
          <button
            type="button"
            onClick={forgetSettings}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] text-ink-500 transition-colors hover:text-coral-700 sm:ml-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove saved settings
          </button>
        </div>
      </section>

      <section className="border-t border-cream-200 pt-5">
        <h2 className="text-sm font-semibold text-ink-900">How your key is handled</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-ink-600">
          <li>The key is saved only in this browser&apos;s local storage on this device.</li>
          <li>
            It is sent with each AI request to the local Maatalu server, which forwards it to your provider and does
            not save or log it.
          </li>
          <li>
            Your conversations, corrections and progress are saved in the local{" "}
            <code className="rounded bg-cream-100 px-1 py-0.5 font-mono text-xs">data/maatalu.db</code> file on this
            computer.
          </li>
          <li>Use &ldquo;Remove saved settings&rdquo; before leaving a shared computer.</li>
        </ul>
      </section>
    </div>
  );
}
