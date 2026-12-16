"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Info,
  Lightbulb,
  Loader2,
  Mic,
  RefreshCw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { MessageBubble } from "@/components/message-bubble";
import { SessionRatingBlock, SessionSummaryBlock } from "@/components/session-review";
import { useSpeechRecognition, useSpeechSynthesis } from "@/hooks/use-speech";
import { apiFetch } from "@/lib/api-client";
import { configIsUsable, loadAiConfig } from "@/lib/client-config";
import {
  guidedTopics,
  levelLabels,
  modeLabels,
  providerPresets,
  roleplayTopics,
  topicForMode,
} from "@/lib/ai/presets";
import { formatClock, formatDateTime, formatDuration } from "@/lib/format";
import type { AiConfig, Level, Message, Mode, Session } from "@/lib/types";

type Stage = "setup" | "chat" | "summary";

interface ModeOption {
  id: Mode;
  title: string;
  description: string;
}

const modeOptions: ModeOption[] = [
  { id: "free", title: "Free talk", description: "Talk about anything, like a real chat." },
  { id: "roleplay", title: "Roleplay", description: "Practise interviews, calls, shops and more." },
  { id: "guided", title: "Guided topic", description: "Stay on one useful everyday theme." },
  { id: "adaptive", title: "Smart practice", description: "The coach reuses your weak spots and new words." },
];

const levelOptions: Array<{ id: Level; title: string; hint: string }> = [
  { id: "beginner", title: "Beginner", hint: "A1–A2" },
  { id: "intermediate", title: "Intermediate", hint: "B1" },
  { id: "advanced", title: "Advanced", hint: "B2+" },
];

function errorText(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Please try again.";
}

function TypingBubble() {
  return (
    <div className="fade-in flex items-center gap-2.5 text-xs text-ink-400">
      <span className="font-semibold text-ink-500">Coach</span>
      <span className="flex items-center gap-1">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </span>
      <span className="sr-only">Your coach is typing</span>
    </div>
  );
}

export function TalkScreen() {
  const [config, setConfig] = useState<AiConfig | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);

  const [stage, setStage] = useState<Stage>("setup");
  const [mode, setMode] = useState<Mode>("free");
  const [level, setLevel] = useState<Level>("beginner");
  const [topic, setTopic] = useState<string>("Everyday conversation");

  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [summaryWarning, setSummaryWarning] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const speech = useSpeechSynthesis();
  const recognition = useSpeechRecognition((text) => {
    setInput((previous) => {
      const existing = previous.trim();
      if (!existing) return text;
      if (existing.toLowerCase().endsWith(text.toLowerCase())) return previous;
      return `${existing} ${text}`;
    });
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  });

  const configured = configIsUsable(config);

  useEffect(() => {
    setConfig(loadAiConfig());
    setConfigLoaded(true);
  }, []);

  useEffect(() => {
    if (stage !== "chat" || !session) return;
    const update = () => {
      const seconds = Math.max(
        1,
        Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000),
      );
      setElapsed(seconds);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [stage, session]);

  useEffect(() => {
    if (stage !== "chat") return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, stage, hint]);

  function chooseMode(nextMode: Mode) {
    setMode(nextMode);
    setTopic((current) => topicForMode(nextMode, current));
    setError(null);
  }

  async function startSession() {
    if (!config || !configIsUsable(config)) {
      setError("Add your AI provider, model and API key in Settings first.");
      return;
    }
    if (starting) return;

    setStarting(true);
    setError(null);
    setNotice(null);
    setHint(null);
    setSummaryWarning(null);
    speech.stop();

    try {
      const data = await apiFetch<{ session: Session; messages: Message[]; warning?: string }>(
        "/api/sessions",
        {
          method: "POST",
          body: JSON.stringify({
            mode,
            level,
            topic: topicForMode(mode, topic),
            aiConfig: config,
          }),
        },
      );
      setSession(data.session);
      setMessages(data.messages);
      setInput("");
      setElapsed(1);
      setStage("chat");
      setNotice(data.warning ?? null);

      const opening = data.messages[data.messages.length - 1];
      if (autoSpeak && speech.supported && opening?.role === "assistant") {
        speech.speak(opening.content);
      }
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setStarting(false);
    }
  }

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || sending || !session || !config) return;
    if (!configIsUsable(config)) {
      setError("Your AI settings are incomplete. Update them in Settings.");
      return;
    }

    recognition.stop();
    speech.stop();
    setError(null);
    setHint(null);
    setSending(true);

    const tempId = `temp-${Date.now()}`;
    const optimistic: Message = {
      id: tempId,
      sessionId: session.id,
      role: "user",
      content: text,
      correction: null,
      newWords: [],
      hintTelugu: null,
      suggestedReplies: [],
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [...previous, optimistic]);
    setInput("");

    try {
      const data = await apiFetch<{ userMessage: Message; assistantMessage: Message }>(
        "/api/chat/turn",
        {
          method: "POST",
          body: JSON.stringify({
            sessionId: session.id,
            content: text,
            aiConfig: config,
          }),
        },
      );
      setMessages((previous) => [
        ...previous.filter((message) => message.id !== tempId),
        data.userMessage,
        data.assistantMessage,
      ]);
      setNotice(null);
      if (autoSpeak && speech.supported) {
        speech.speak(data.assistantMessage.content);
      }
    } catch (caught) {
      setMessages((previous) => previous.filter((message) => message.id !== tempId));
      setInput(text);
      setError(errorText(caught));
    } finally {
      setSending(false);
    }
  }

  async function requestHint() {
    if (!session || !config || hintLoading || sending) return;
    if (!configIsUsable(config)) {
      setError("Your AI settings are incomplete. Update them in Settings.");
      return;
    }
    setHintLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ hintTelugu: string }>("/api/chat/hint", {
        method: "POST",
        body: JSON.stringify({ sessionId: session.id, aiConfig: config }),
      });
      setHint(data.hintTelugu);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setHintLoading(false);
    }
  }

  async function finishSession() {
    if (!session || ending) return;
    const hasUserTurns = messages.some((message) => message.role === "user");
    if (hasUserTurns && !window.confirm("End this conversation and get your feedback?")) return;

    setEnding(true);
    setError(null);
    recognition.stop();
    speech.stop();

    try {
      const data = await apiFetch<{ session: Session; warning?: string }>(
        `/api/sessions/${session.id}/end`,
        {
          method: "POST",
          body: JSON.stringify({
            aiConfig: config ?? undefined,
            durationSeconds: Math.min(4 * 3600, Math.max(1, elapsed)),
          }),
        },
      );
      setSession(data.session);
      setSummaryWarning(data.warning ?? null);
      setStage("summary");
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setEnding(false);
    }
  }

  function resetToSetup() {
    recognition.stop();
    speech.stop();
    setStage("setup");
    setSession(null);
    setMessages([]);
    setInput("");
    setHint(null);
    setError(null);
    setNotice(null);
    setSummaryWarning(null);
    setElapsed(0);
  }

  function toggleAutoSpeak() {
    if (autoSpeak) speech.stop();
    setAutoSpeak((value) => !value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  if (!configLoaded) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-2/3 animate-pulse rounded-lg bg-cream-100" />
        <div className="h-80 animate-pulse rounded-xl bg-cream-100" />
      </div>
    );
  }

  const lastAssistantId = [...messages].reverse().find((message) => message.role === "assistant")?.id;
  const providerLabel = config ? providerPresets[config.provider].label : "";
  const topicOptions = mode === "roleplay" ? roleplayTopics : mode === "guided" ? guidedTopics : [];

  if (stage === "chat" && session) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-ink-500">
              {modeLabels[session.mode]} · {levelLabels[session.level].split(" · ")[0]}
            </p>
            <h1 className="font-display mt-0.5 truncate text-2xl tracking-tight text-ink-950">{session.topic}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm tabular-nums text-ink-500" title="Practice time">
              {formatClock(elapsed)}
            </span>
            <button
              type="button"
              onClick={finishSession}
              disabled={ending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink-950 px-3.5 py-2 text-[13px] font-medium text-cream-50 transition-colors hover:bg-ink-800 disabled:opacity-60"
            >
              {ending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {ending ? "Reviewing…" : "End & review"}
            </button>
          </div>
        </div>

        <section className="card flex h-[calc(100dvh-16rem)] min-h-[320px] flex-col overflow-hidden sm:h-[calc(100dvh-14rem)]">
          <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-4 py-2.5 sm:px-5">
            <p className="text-[13px] font-semibold text-ink-950">AI coach</p>
            <button
              type="button"
              onClick={toggleAutoSpeak}
              title={autoSpeak ? "Stop reading replies aloud" : "Read replies aloud"}
              aria-pressed={autoSpeak}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                autoSpeak
                  ? "text-teal-800 hover:bg-teal-50"
                  : "text-ink-500 hover:bg-cream-100 hover:text-ink-800"
              }`}
            >
              {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {autoSpeak ? "Voice on" : "Voice off"}
            </button>
          </div>

          <div className="scroll-slim flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onSpeak={speech.supported ? speech.speak : undefined}
                onSuggest={
                  message.role === "assistant" && message.id === lastAssistantId && !sending
                    ? (reply) => void sendMessage(reply)
                    : undefined
                }
              />
            ))}
            {sending ? <TypingBubble /> : null}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-cream-200 px-4 py-3 sm:px-5 sm:py-4">
            {notice ? (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{notice}</p>
              </div>
            ) : null}
            {error ? (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-coral-200 bg-coral-50/60 px-3 py-2 text-xs text-coral-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}
            {recognition.error ? (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{recognition.error}</p>
                <button
                  type="button"
                  onClick={() => recognition.setError(null)}
                  className="ml-auto shrink-0 text-amber-700 hover:text-amber-900"
                  aria-label="Dismiss voice message"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
            {hint ? (
              <div className="mb-3 flex items-start gap-2 rounded-r-md border-l-2 border-amber-500/70 bg-amber-50/60 py-2 pl-3 pr-2.5">
                <Lightbulb className="mt-1 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-amber-800">Hint · సూచన</p>
                  <p className="telugu mt-0.5 text-sm text-amber-900">{hint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setHint(null)}
                  className="shrink-0 text-amber-700 hover:text-amber-900"
                  aria-label="Dismiss hint"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {recognition.listening && recognition.interim ? (
              <p className="mb-2 px-1 text-xs italic text-ink-500">“{recognition.interim}”</p>
            ) : null}

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={recognition.toggle}
                disabled={sending || !recognition.supported}
                title={
                  recognition.supported
                    ? recognition.listening
                      ? "Stop listening"
                      : "Speak your reply"
                    : "Voice input works best in Chrome or Edge"
                }
                aria-label={recognition.listening ? "Stop voice input" : "Start voice input"}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:opacity-40 ${
                  recognition.listening
                    ? "listening-ring border-coral-500 bg-coral-500 text-white"
                    : "border-cream-300 bg-white text-ink-700 hover:border-teal-600 hover:text-teal-800"
                }`}
              >
                {recognition.listening ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-4 w-4" />}
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={2000}
                disabled={sending}
                placeholder={
                  recognition.listening
                    ? "Listening… speak in English"
                    : "Type your reply, or tap the mic to speak…"
                }
                className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-cream-300 bg-white px-3 py-2 text-[15px] leading-relaxed text-ink-950 placeholder:text-ink-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 disabled:opacity-60"
              />

              <button
                type="button"
                onClick={() => void sendMessage()}
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white transition-colors hover:bg-teal-800 disabled:bg-cream-200 disabled:text-ink-400"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={requestHint}
                  disabled={hintLoading || sending}
                  className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-50 disabled:opacity-50"
                >
                  {hintLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Lightbulb className="h-3.5 w-3.5" />
                  )}
                  {hintLoading ? "Thinking…" : "Hint in Telugu"}
                </button>
                {!recognition.supported ? (
                  <span className="text-[11px] text-ink-400">Voice works best in Chrome or Edge — typing always works.</span>
                ) : null}
              </div>
              <span className="hidden text-[11px] text-ink-400 sm:inline">
                Enter to send · Shift+Enter for a new line
              </span>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (stage === "summary" && session) {
    const turns = messages.filter((message) => message.role === "user").length;
    const corrections = messages.filter(
      (message) => message.role === "assistant" && message.correction,
    ).length;
    const rating = session.rating;

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <header>
          <p className="text-[13px] font-medium text-teal-700">Session complete</p>
          <h1 className="font-display mt-1 text-3xl tracking-tight text-ink-950">{session.topic}</h1>
          <p className="mt-1.5 text-sm text-ink-500">
            {formatDateTime(session.startedAt)} · {formatDuration(session.durationSeconds ?? elapsed)}
          </p>
        </header>

        <section className="card space-y-6 p-5 sm:p-7">
          {summaryWarning ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>{summaryWarning}</p>
            </div>
          ) : null}

          <div className="grid grid-cols-3 divide-x divide-cream-200">
            <div className="pr-3">
              <p className="font-display text-3xl text-ink-950">{turns}</p>
              <p className="mt-1 text-xs text-ink-500">Your turns</p>
            </div>
            <div className="px-3">
              <p className="font-display text-3xl text-ink-950">{corrections}</p>
              <p className="mt-1 text-xs text-ink-500">Corrections</p>
            </div>
            <div className="pl-3">
              <p className="font-display text-3xl text-ink-950">
                {formatDuration(session.durationSeconds ?? elapsed).replace(" min", "m").replace(" sec", "s")}
              </p>
              <p className="mt-1 text-xs text-ink-500">Practice time</p>
            </div>
          </div>

          {session.summary ? (
            <div className="border-t border-cream-200 pt-6">
              <SessionSummaryBlock summary={session.summary} />
            </div>
          ) : null}

          {rating ? (
            <div className="border-t border-cream-200 pt-6">
              <SessionRatingBlock rating={rating} />
            </div>
          ) : (
            <p className="rounded-lg bg-cream-100/70 px-3.5 py-3 text-sm text-ink-600">
              No AI rating was available for this session. Your transcript and simple recap are still saved.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-cream-200 pt-5">
            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Practise again
            </button>
            <Link
              href={`/sessions/${session.id}`}
              className="rounded-lg border border-cream-300 bg-white px-4 py-2.5 text-sm font-medium text-ink-800 transition-colors hover:border-teal-600 hover:text-teal-900"
            >
              Read transcript
            </Link>
            <Link
              href="/progress"
              className="inline-flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline"
            >
              View progress
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl tracking-tight text-ink-950 sm:text-[2.15rem]">
          Start a conversation
        </h1>
        <p className="telugu mt-2 text-[15px] text-ink-600">
          తెలుగు నుంచి ఇంగ్లీష్ — రోజూ మాట్లాడి, తప్పులు సవరించుకుంటూ నేర్చుకోండి.
        </p>
      </header>

      {!configured ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h2 className="text-sm font-semibold text-ink-950">Connect your own AI first</h2>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-600">
              Add your provider, model and API key in Settings. The key stays in this browser and is only used to
              power your conversations.
            </p>
          </div>
          <Link
            href="/settings"
            className="mt-3 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-ink-950 px-3.5 py-2 text-[13px] font-medium text-cream-50 transition-colors hover:bg-ink-800 sm:mt-0"
          >
            Open Settings
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : null}

      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink-950">How do you want to practise?</h2>
          {configured && config ? (
            <Link href="/settings" className="text-xs text-ink-500 transition-colors hover:text-teal-800">
              {providerLabel} · <span className="font-mono">{config.model}</span> · Change
            </Link>
          ) : null}
        </div>

        <div className="mt-5">
          <p className="text-[13px] font-semibold text-ink-800">Practice mode</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {modeOptions.map((option) => {
              const selected = mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => chooseMode(option.id)}
                  aria-pressed={selected}
                  className={`rounded-lg border px-3.5 py-3 text-left transition-colors ${
                    selected
                      ? "border-teal-700 bg-teal-50/60"
                      : "border-cream-200 bg-white hover:border-cream-300"
                  }`}
                >
                  <span className="block text-sm font-semibold text-ink-950">{option.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-500">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {topicOptions.length > 0 ? (
          <div className="mt-5">
            <label htmlFor="scenario" className="text-[13px] font-semibold text-ink-800">
              {mode === "roleplay" ? "Scenario" : "Topic"}
            </label>
            <select
              id="scenario"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className="mt-2 w-full rounded-lg border border-cream-300 bg-white px-3 py-2.5 text-sm text-ink-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 sm:max-w-sm"
            >
              {topicOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="mt-5 rounded-lg bg-cream-100/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-600">
            {mode === "adaptive"
              ? "The coach will shape the conversation around your recent corrections and new words."
              : "The coach will follow your lead — talk about work, family, travel, food, anything you like."}
          </p>
        )}

        <div className="mt-5">
          <p className="text-[13px] font-semibold text-ink-800">Your English level</p>
          <div className="mt-2 inline-flex rounded-lg border border-cream-200 bg-cream-100/70 p-1">
            {levelOptions.map((option) => {
              const selected = level === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setLevel(option.id)}
                  aria-pressed={selected}
                  className={`rounded-md px-3.5 py-1.5 text-[13px] transition-colors ${
                    selected
                      ? "bg-white font-semibold text-ink-950 ring-1 ring-cream-200"
                      : "text-ink-600 hover:text-ink-950"
                  }`}
                >
                  {option.title}
                  <span className={`ml-1.5 ${selected ? "font-normal text-ink-500" : "text-ink-400"}`}>
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {error ? (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-coral-200 bg-coral-50/60 px-3 py-2 text-xs text-coral-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-4 border-t border-cream-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-sm text-xs leading-relaxed text-ink-500">
            {configured
              ? "Your API key stays in this browser. Corrections and ratings are saved only in your local database."
              : "No key is stored on the server. You can change or remove it any time in Settings."}
          </p>
          <button
            type="button"
            onClick={() => void startSession()}
            disabled={!configured || starting}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:bg-cream-200 disabled:text-ink-400"
          >
            {starting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting…
              </>
            ) : (
              <>
                Start talking
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
