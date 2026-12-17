"use client";

import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Clock,
  Compass,
  Download,
  Info,
  Lightbulb,
  Loader2,
  type LucideIcon,
  MessageSquareText,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";

import { ArcReactor } from "@/shared/ui";
import { MessageBubble } from "@/features/talk/components/message-bubble";
import {
  SessionRatingBlock,
  SessionSummaryBlock,
} from "@/features/sessions/components/session-review";
import { VoiceSelector } from "@/features/talk/components/voice-selector";
import { useSpeechRecognition, useSpeechSynthesis } from "@/features/talk/hooks/use-speech";
import {
  guidedTopics,
  levelLabels,
  modeLabels,
  providerPresets,
  roleplayTopics,
  topicForMode,
} from "@/shared/lib/ai/presets";
import { apiFetch } from "@/shared/lib/api-client";
import { configIsUsable, loadAiConfig } from "@/shared/lib/client-config";
import {
  formatClock,
  formatCompactDuration,
  formatDateTime,
  formatDuration,
} from "@/shared/lib/format";
import type { AiConfig, Level, Message, Mode, Session } from "@/shared/lib/types";

type Stage = "setup" | "chat" | "summary";

interface ModeOption {
  id: Mode;
  title: string;
  description: string;
  icon: LucideIcon;
}

const modeOptions: ModeOption[] = [
  {
    id: "free",
    title: "Free talk",
    description: "Talk about anything, like a real chat.",
    icon: MessageSquareText,
  },
  {
    id: "roleplay",
    title: "Roleplay",
    description: "Practise interviews, calls, shops and more.",
    icon: Briefcase,
  },
  {
    id: "guided",
    title: "Guided topic",
    description: "Stay on one useful everyday theme.",
    icon: Compass,
  },
  {
    id: "adaptive",
    title: "Smart practice",
    description: "The coach reuses your weak spots and new words.",
    icon: Sparkles,
  },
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
    <div className="animate-fade-in flex items-center gap-2.5 px-1">
      <span className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-arc-300">
        J.A.R.V.I.S.
      </span>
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
  const [topics, setTopics] = useState<Record<Mode, string>>(() => ({
    free: topicForMode("free", ""),
    roleplay: topicForMode("roleplay", ""),
    guided: topicForMode("guided", ""),
    adaptive: topicForMode("adaptive", ""),
  }));
  const topic = topics[mode];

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
  const [voiceSelectorOpen, setVoiceSelectorOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const startingRef = useRef(false);
  const sendingRef = useRef(false);
  const endingRef = useRef(false);
  const hintLoadingRef = useRef(false);
  const hintRequestRef = useRef(0);

  const {
    supported: speechSupported,
    speaking,
    speakingText,
    speak,
    stop: stopSpeaking,
    voices,
    selectedVoice,
    setVoice,
  } = useSpeechSynthesis();
  const {
    supported: recognitionSupported,
    listening,
    requesting: requestingMic,
    interim,
    error: recognitionError,
    errorKind: recognitionErrorKind,
    clearError: clearRecognitionError,
    cancel: cancelRecognition,
    toggle: toggleRecognition,
    isMobileSafari,
    offlineVoice,
    installingOfflineVoice,
    installOfflineVoice,
  } = useSpeechRecognition((text) => {
    setInput((previous) => {
      const existing = previous.trim();
      if (!existing) return text;
      if (existing.toLowerCase().endsWith(text.toLowerCase())) return previous;
      return `${existing} ${text}`;
    });
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  });

  const cleanupVoice = useCallback(() => {
    cancelRecognition();
    stopSpeaking();
  }, [cancelRecognition, stopSpeaking]);

  function invalidateHint() {
    hintRequestRef.current += 1;
    hintLoadingRef.current = false;
    setHintLoading(false);
  }

  function handleSpeak(text: string) {
    if (speaking && speakingText === text) {
      stopSpeaking();
    } else {
      speak(text);
    }
  }

  const configured = configIsUsable(config);

  useEffect(() => {
    const syncConfig = () => setConfig(loadAiConfig());
    syncConfig();
    setConfigLoaded(true);
    window.addEventListener("storage", syncConfig);
    return () => window.removeEventListener("storage", syncConfig);
  }, []);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  }, []);

  useEffect(() => {
    if (stage !== "chat" || !session) return;
    const update = () => {
      const seconds = Math.max(
        1,
        Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)
      );
      setElapsed(seconds);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [stage, session]);

  useEffect(() => {
    if (stage !== "chat") return;
    const container = chatScrollRef.current;
    if (!container) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.scrollTo({ top: container.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [stage]);

  function chooseMode(nextMode: Mode) {
    setMode(nextMode);
    setTopics((current) => ({
      ...current,
      [nextMode]: current[nextMode] || topicForMode(nextMode, current[nextMode] ?? ""),
    }));
    setError(null);
  }

  function chooseTopic(nextTopic: string) {
    setTopics((current) => ({ ...current, [mode]: nextTopic }));
  }

  async function startSession() {
    if (!config || !configIsUsable(config)) {
      setError("Add your AI provider and model (and API key if required) in Settings first.");
      return;
    }
    if (starting || startingRef.current) return;

    startingRef.current = true;
    setStarting(true);
    setError(null);
    setNotice(null);
    setHint(null);
    setSummaryWarning(null);
    cleanupVoice();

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
        }
      );
      setSession(data.session);
      setMessages(data.messages);
      setInput("");
      setElapsed(1);
      setStage("chat");
      setNotice(data.warning ?? null);

      const opening = data.messages[data.messages.length - 1];
      if (autoSpeak && speechSupported && opening?.role === "assistant") {
        speak(opening.content);
      }
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (
      !text ||
      sending ||
      sendingRef.current ||
      ending ||
      endingRef.current ||
      !session ||
      !config
    ) {
      return;
    }
    if (!configIsUsable(config)) {
      setError("Your AI settings are incomplete. Update them in Settings.");
      return;
    }

    cleanupVoice();
    invalidateHint();
    setError(null);
    setHint(null);
    sendingRef.current = true;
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
        }
      );
      setMessages((previous) => [
        ...previous.filter((message) => message.id !== tempId),
        data.userMessage,
        data.assistantMessage,
      ]);
      setNotice(null);
      if (autoSpeak && speechSupported) {
        speak(data.assistantMessage.content);
      }
    } catch (caught) {
      setMessages((previous) => previous.filter((message) => message.id !== tempId));
      setInput(text);
      setError(errorText(caught));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  async function requestHint() {
    if (
      !session ||
      !config ||
      hintLoading ||
      hintLoadingRef.current ||
      sending ||
      sendingRef.current ||
      ending ||
      endingRef.current
    ) {
      return;
    }
    if (!configIsUsable(config)) {
      setError("Your AI settings are incomplete. Update them in Settings.");
      return;
    }
    hintLoadingRef.current = true;
    setHintLoading(true);
    setError(null);
    const requestId = hintRequestRef.current + 1;
    hintRequestRef.current = requestId;
    try {
      const data = await apiFetch<{ hintTelugu: string }>("/api/chat/hint", {
        method: "POST",
        body: JSON.stringify({ sessionId: session.id, aiConfig: config }),
      });
      if (hintRequestRef.current === requestId) {
        setHint(data.hintTelugu);
      }
    } catch (caught) {
      if (hintRequestRef.current === requestId) {
        setError(errorText(caught));
      }
    } finally {
      if (hintRequestRef.current === requestId) {
        hintLoadingRef.current = false;
        setHintLoading(false);
      }
    }
  }

  async function finishSession() {
    if (!session || ending || endingRef.current || sending || sendingRef.current) return;
    const hasUserTurns = messages.some((message) => message.role === "user");
    if (hasUserTurns && !window.confirm("End this conversation and get your feedback?")) return;

    endingRef.current = true;
    setEnding(true);
    setError(null);
    invalidateHint();
    setHint(null);
    cleanupVoice();

    try {
      const data = await apiFetch<{ session: Session; warning?: string }>(
        `/api/sessions/${session.id}/end`,
        {
          method: "POST",
          body: JSON.stringify({
            aiConfig: config ?? undefined,
            durationSeconds: Math.min(4 * 3600, Math.max(1, elapsed)),
          }),
        }
      );
      setSession(data.session);
      setSummaryWarning(data.warning ?? null);
      setStage("summary");
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      endingRef.current = false;
      setEnding(false);
    }
  }

  function resetToSetup() {
    cleanupVoice();
    invalidateHint();
    setStage("setup");
    setSession(null);
    setMessages([]);
    setInput("");
    setHint(null);
    setError(null);
    setNotice(null);
    setSummaryWarning(null);
    setElapsed(0);
    setVoiceSelectorOpen(false);
  }

  function toggleAutoSpeak() {
    if (autoSpeak) stopSpeaking();
    setAutoSpeak((value) => !value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendMessage();
    }
  }

  if (!configLoaded) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="hud-skeleton h-44 w-full" />
        <div className="hud-skeleton h-96 w-full" />
      </div>
    );
  }

  const lastAssistantId = messages.findLast((message) => message.role === "assistant")?.id;
  const providerLabel = config ? providerPresets[config.provider].label : "";
  const topicOptions = mode === "roleplay" ? roleplayTopics : mode === "guided" ? guidedTopics : [];
  const canRetryVoice =
    recognitionSupported &&
    recognitionErrorKind !== "insecure" &&
    recognitionErrorKind !== "language";
  const canUseOfflineVoice = offlineVoice === "downloadable" || offlineVoice === "downloading";

  if (stage === "chat" && session) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="hud-label flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{modeLabels[session.mode]}</span>
              <span className="text-ink-600">{/* */}</span>
              <span>{levelLabels[session.level].split(" · ")[0]}</span>
            </p>
            <h1 className="mt-1.5 truncate font-display text-xl font-bold tracking-wide text-ink-50 sm:text-2xl">
              {session.topic}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center gap-2 rounded border border-arc-400/20 bg-abyss/60 px-2.5 py-1.5 font-mono text-xs tabular-nums text-arc-200"
              title="Practice time"
            >
              <Clock className="h-3.5 w-3.5 text-arc-400/80" />
              {formatClock(elapsed)}
            </span>
            <button
              type="button"
              onClick={finishSession}
              disabled={ending || sending}
              title={sending ? "Wait for the coach's reply before ending" : undefined}
              className="hud-btn-gold px-3.5 py-2"
            >
              {ending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Square className="h-3 w-3 fill-current" />
              )}
              {ending ? "Reviewing…" : "End & review"}
            </button>
          </div>
        </div>

        <section className="hud-panel flex h-[calc(100dvh-17rem)] min-h-[340px] flex-col overflow-hidden sm:h-[calc(100dvh-15rem)]">
          <span className="scanline" aria-hidden />
          <div className="flex items-center justify-between gap-3 border-b border-arc-400/12 bg-arc-400/[0.03] px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-arc-400 text-arc-400 shadow-[0_0_8px_#2ed7ff] animate-pulse-dot" />
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-arc-200">
                AI Coach {/* Online */}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <VoiceSelector
                voice={selectedVoice}
                voices={voices}
                onChange={setVoice}
                supported={speechSupported}
                open={voiceSelectorOpen}
                onOpenChange={setVoiceSelectorOpen}
              />
              {speechSupported ? (
                <button
                  type="button"
                  onClick={toggleAutoSpeak}
                  title={autoSpeak ? "Stop reading replies aloud" : "Read replies aloud"}
                  aria-pressed={autoSpeak}
                  className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-all ${
                    autoSpeak
                      ? "border-arc-400/45 bg-arc-400/10 text-arc-200 shadow-[0_0_14px_-6px_rgba(46,215,255,0.7)]"
                      : "border-arc-400/15 text-ink-400 hover:border-arc-400/35 hover:text-arc-200"
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  {autoSpeak ? "Voice on" : "Voice off"}
                </button>
              ) : null}
            </div>
          </div>

          <div
            ref={chatScrollRef}
            className="scroll-slim flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-busy={sending}
            aria-label="Conversation"
          >
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onSpeak={speechSupported ? handleSpeak : undefined}
                isSpeaking={speaking && speakingText === message.content}
                onSuggest={
                  message.role === "assistant" &&
                  message.id === lastAssistantId &&
                  !sending &&
                  !ending
                    ? (reply) => void sendMessage(reply)
                    : undefined
                }
                suggestionsDisabled={sending || ending}
              />
            ))}
            {sending ? <TypingBubble /> : null}
          </div>

          <div className="border-t border-arc-400/12 bg-abyss/45 px-4 py-3 sm:px-5 sm:py-4">
            {notice ? (
              <div className="hud-callout hud-callout-gold mb-3">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{notice}</p>
              </div>
            ) : null}
            {error ? (
              <div className="hud-callout hud-callout-ember mb-3" role="alert">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}
            {recognitionError ? (
              <div className="hud-callout hud-callout-gold mb-3" role="status">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p>{recognitionError}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {canRetryVoice ? (
                      <button
                        type="button"
                        onClick={toggleRecognition}
                        disabled={requestingMic || sending || ending}
                        className="inline-flex items-center gap-1 rounded border border-gold-400/30 bg-gold-400/[0.08] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-gold-100 transition-colors hover:border-gold-300/60 hover:bg-gold-400/15 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {requestingMic ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3 w-3" />
                        )}
                        {requestingMic ? "Checking mic…" : "Try mic again"}
                      </button>
                    ) : null}
                    {recognitionErrorKind === "network" && canUseOfflineVoice ? (
                      <button
                        type="button"
                        onClick={() => void installOfflineVoice()}
                        disabled={installingOfflineVoice || requestingMic || sending || ending}
                        className="inline-flex items-center gap-1 rounded border border-gold-400/30 bg-gold-400/[0.08] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-gold-100 transition-colors hover:border-gold-300/60 hover:bg-gold-400/15 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {installingOfflineVoice ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                        {installingOfflineVoice ? "Preparing offline voice…" : "Use offline voice"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => textareaRef.current?.focus()}
                      className="inline-flex items-center rounded border border-arc-400/25 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-arc-200 transition-colors hover:border-arc-400/60 hover:bg-arc-400/10"
                    >
                      Type instead
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearRecognitionError}
                  className="ml-auto shrink-0 self-start text-gold-300 hover:text-gold-100"
                  aria-label="Dismiss voice message"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
            {hint ? (
              <div className="mb-3 flex items-start gap-2.5 rounded-md border border-gold-400/30 bg-gold-400/[0.07] px-3 py-2.5">
                <Lightbulb className="mt-1 h-3.5 w-3.5 shrink-0 text-gold-300 drop-shadow-[0_0_6px_rgba(255,181,58,0.7)]" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">
                    <Lightbulb className="h-3.5 w-3.5 text-gold-300 drop-shadow-[0_0_6px_rgba(255,181,58,0.7)]" />
                    Hint
                    <span className="text-gold-300/50">{/* */}</span>
                    <span className="text-[11px] tracking-[0.12em] text-gold-300/80">
                      Reply helper
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-gold-100">{hint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setHint(null)}
                  className="shrink-0 text-gold-300/80 hover:text-gold-100"
                  aria-label="Dismiss hint"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {listening && interim ? (
              <p className="mb-2 px-1 font-mono text-[11px] italic text-arc-200/80">“{interim}”</p>
            ) : null}

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={toggleRecognition}
                disabled={sending || ending || !recognitionSupported || requestingMic}
                title={
                  requestingMic
                    ? "Waiting for microphone permission…"
                    : isMobileSafari
                      ? "Tap to start listening, then speak immediately"
                      : recognitionSupported
                        ? listening
                          ? "Stop listening"
                          : "Speak your reply"
                        : "Voice input works best in Chrome or Edge"
                }
                aria-label={
                  requestingMic
                    ? "Waiting for microphone permission"
                    : listening
                      ? "Stop voice input"
                      : "Start voice input"
                }
                aria-busy={requestingMic}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded border transition-all disabled:opacity-30 ${
                  listening
                    ? "listening-ring border-ember-400 bg-ember-500/90 text-white"
                    : "border-arc-400/25 bg-abyss/60 text-arc-200 hover:border-arc-400/70 hover:bg-arc-400/10 hover:shadow-[0_0_18px_-6px_rgba(46,215,255,0.6)]"
                }`}
              >
                {requestingMic ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : listening ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={2000}
                disabled={sending || ending}
                placeholder={
                  requestingMic
                    ? "Waiting for microphone permission…"
                    : listening
                      ? "Listening… speak in English"
                      : "Type your reply, or tap the mic to speak…"
                }
                className="hud-input max-h-28 min-h-10 flex-1 resize-none overflow-y-auto py-2 leading-relaxed"
              />

              <button
                type="button"
                onClick={() => void sendMessage()}
                disabled={sending || ending || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-arc-300/60 bg-gradient-to-b from-arc-300 to-arc-500 text-[#02131b] shadow-[0_0_20px_-6px_rgba(46,215,255,0.8)] transition-all hover:shadow-[0_0_28px_-4px_rgba(46,215,255,0.95)] disabled:border-arc-400/15 disabled:bg-abyss disabled:bg-none disabled:text-ink-600 disabled:shadow-none"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={requestHint}
                  disabled={hintLoading || sending || ending}
                  className="inline-flex items-center gap-1.5 rounded border border-gold-400/25 bg-gold-400/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-gold-200 transition-all hover:border-gold-400/60 hover:bg-gold-400/10 hover:shadow-[0_0_16px_-6px_rgba(255,181,58,0.6)] disabled:opacity-40"
                >
                  {hintLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Lightbulb className="h-3.5 w-3.5" />
                  )}
                  {hintLoading ? "Thinking…" : "Get hint"}
                </button>
                {!recognitionSupported ? (
                  <span className="text-[11px] text-ink-400">
                    Voice works best in Chrome or Edge — typing always works.
                  </span>
                ) : null}
              </div>
              <span className="hidden font-mono text-[10px] text-ink-500 sm:inline">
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
      (message) => message.role === "assistant" && message.correction
    ).length;
    const rating = session.rating;

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="animate-fade-up">
          <p className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-signal-300">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-400 shadow-[0_0_8px_#3cf5aa] animate-pulse-dot" />
            Session complete {/* Debrief ready */}
          </p>
          <h1 className="mt-2.5 font-display text-2xl font-bold tracking-wide text-ink-50 sm:text-3xl">
            {session.topic}
          </h1>
          <p className="mt-2 font-mono text-xs text-ink-400">
            {formatDateTime(session.startedAt)} ·{" "}
            {formatDuration(session.durationSeconds ?? elapsed)}
          </p>
        </header>

        <section className="hud-panel animate-fade-up relative space-y-6 overflow-hidden p-5 [animation-delay:80ms] sm:p-7">
          <span className="scanline" aria-hidden />
          {summaryWarning ? (
            <div className="hud-callout hud-callout-gold">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>{summaryWarning}</p>
            </div>
          ) : null}

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            <div className="rounded-md border border-arc-400/14 bg-arc-400/[0.04] px-3 py-3.5">
              <p className="font-display text-2xl font-bold leading-none text-arc-200 text-glow-arc sm:text-3xl">
                {turns}
              </p>
              <p className="hud-label mt-2 text-[8px] tracking-[0.18em] text-ink-400">Your turns</p>
            </div>
            <div className="rounded-md border border-gold-400/18 bg-gold-400/[0.05] px-3 py-3.5">
              <p className="font-display text-2xl font-bold leading-none text-gold-300 text-glow-gold sm:text-3xl">
                {corrections}
              </p>
              <p className="hud-label mt-2 text-[8px] tracking-[0.18em] text-ink-400">
                Corrections
              </p>
            </div>
            <div className="rounded-md border border-arc-400/14 bg-arc-400/[0.04] px-3 py-3.5">
              <p className="font-display text-2xl font-bold leading-none text-arc-200 text-glow-arc sm:text-3xl">
                {formatCompactDuration(session.durationSeconds ?? elapsed)}
              </p>
              <p className="hud-label mt-2 text-[8px] tracking-[0.18em] text-ink-400">
                Practice time
              </p>
            </div>
          </div>

          {session.summary ? (
            <div className="border-t border-arc-400/10 pt-6">
              <SessionSummaryBlock summary={session.summary} />
            </div>
          ) : null}

          {rating ? (
            <div className="border-t border-arc-400/10 pt-6">
              <SessionRatingBlock rating={rating} />
            </div>
          ) : (
            <p className="rounded-md border border-arc-400/15 bg-abyss/60 px-3.5 py-3 text-sm text-ink-300">
              No AI rating was available for this session. Your transcript and simple recap are
              still saved.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-arc-400/10 pt-5">
            <button type="button" onClick={resetToSetup} className="hud-btn-primary px-4 py-2.5">
              <RefreshCw className="h-3.5 w-3.5" />
              Practise again
            </button>
            <Link href={`/sessions/${session.id}`} className="hud-btn-ghost px-4 py-2.5">
              Read transcript
            </Link>
            <Link
              href="/progress"
              className="inline-flex items-center gap-1.5 px-1 font-mono text-[11px] uppercase tracking-[0.16em] text-arc-300 transition-colors hover:text-arc-100"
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
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="animate-fade-up relative overflow-hidden rounded-lg border border-arc-400/15 bg-gradient-to-br from-panel/85 via-abyss/65 to-transparent px-5 py-6 sm:px-7 sm:py-8">
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-l from-arc-400/[0.07] to-transparent sm:block" />
        <div className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 opacity-90 sm:block">
          <ArcReactor size={176} />
        </div>
        <p className="hud-label relative flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-signal-400 shadow-[0_0_8px_#3cf5aa] animate-pulse-dot" />
          Jingo Core {/* Standby */}
        </p>
        <h1 className="relative mt-3 max-w-md font-display text-2xl font-bold leading-tight tracking-wide text-ink-50 sm:text-[2rem]">
          Start a <span className="text-arc-300 text-glow-arc">conversation</span>
        </h1>
        <p className="relative mt-3 max-w-md text-[15px] leading-relaxed text-ink-200">
          Speak English every day, get gentle corrections, and build confidence one conversation at
          a time.
        </p>
      </header>

      {!configured ? (
        <section className="hud-callout hud-callout-gold animate-fade-up flex-col gap-3 p-4 [animation-delay:60ms] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-200">
              <AlertCircle className="h-3.5 w-3.5" />
              Connect your own AI first
            </h2>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-gold-100/80">
              Add your provider, model and API key in Settings. The key stays in this browser and is
              only used to power your conversations.
            </p>
          </div>
          <Link href="/settings" className="hud-btn-ghost shrink-0 px-3.5 py-2">
            Open Settings
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : null}

      <section className="hud-panel animate-fade-up p-5 [animation-delay:120ms] sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-arc-200">
            <span className="text-arc-400/70">{/* */}</span>
            How do you want to practise?
          </h2>
          {configured && config ? (
            <Link
              href="/settings"
              className="font-mono text-[10px] text-ink-400 transition-colors hover:text-arc-200"
            >
              {providerLabel} · <span className="text-arc-300/90">{config.model}</span> · Change
            </Link>
          ) : null}
        </div>

        <div className="mt-6">
          <p className="hud-label text-[9px] text-ink-400">Practice mode</p>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {modeOptions.map((option) => {
              const selected = mode === option.id;
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => chooseMode(option.id)}
                  aria-pressed={selected}
                  className={`group relative flex items-start gap-3 rounded-md border p-3.5 text-left transition-all duration-300 ${
                    selected
                      ? "border-arc-400/70 bg-arc-400/[0.09] shadow-[0_0_28px_-12px_rgba(46,215,255,0.75)]"
                      : "border-arc-400/12 bg-abyss/40 hover:border-arc-400/40 hover:bg-arc-400/[0.04]"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border transition-all ${
                      selected
                        ? "border-arc-400/70 bg-arc-400/15 text-arc-200 shadow-[0_0_16px_-4px_rgba(46,215,255,0.8)]"
                        : "border-arc-400/20 bg-arc-400/[0.04] text-ink-300 group-hover:text-arc-200"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`font-display text-[11px] font-semibold uppercase tracking-[0.15em] ${
                          selected ? "text-arc-100" : "text-ink-100"
                        }`}
                      >
                        {option.title}
                      </span>
                      {selected ? (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-arc-300 shadow-[0_0_8px_#2ed7ff]" />
                      ) : null}
                    </span>
                    <span className="mt-1 block text-[13px] leading-snug text-ink-300">
                      {option.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {topicOptions.length > 0 ? (
          <div className="mt-6">
            <label htmlFor="scenario" className="hud-label text-[9px] text-ink-400">
              {mode === "roleplay" ? "Scenario" : "Topic"}
            </label>
            <select
              id="scenario"
              value={topic}
              onChange={(event) => chooseTopic(event.target.value)}
              className="hud-input mt-2.5 sm:max-w-sm"
            >
              {topicOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="mt-6 rounded-md border border-arc-400/12 bg-arc-400/[0.035] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-300">
            {mode === "adaptive"
              ? "The coach reuses your recent corrections and saved words naturally. New here? It starts with a balanced conversation."
              : "The coach will follow your lead — talk about work, family, travel, food, anything you like."}
          </p>
        )}

        <div className="mt-6">
          <p className="hud-label text-[9px] text-ink-400">Your English level</p>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-md border border-arc-400/15 bg-abyss/50 p-1.5">
            {levelOptions.map((option) => {
              const selected = level === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setLevel(option.id)}
                  aria-pressed={selected}
                  className={`rounded border px-1.5 py-2 text-center transition-all sm:px-2.5 ${
                    selected
                      ? "border-arc-400/60 bg-arc-400/12 text-arc-100 shadow-[0_0_18px_-8px_rgba(46,215,255,0.75)]"
                      : "border-transparent text-ink-300 hover:bg-arc-400/[0.05] hover:text-ink-100"
                  }`}
                >
                  <span className="block font-display text-[9px] font-semibold uppercase tracking-[0.12em] sm:text-[10px]">
                    {option.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px] text-ink-400">
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {error ? (
          <div className="hud-callout hud-callout-ember mt-5" role="alert">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}
        {isMobileSafari ? (
          <div className="hud-callout hud-callout-gold mt-5">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>
              On iOS: tap the mic button, then speak immediately. iOS requires a user gesture per
              session.
            </p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-4 border-t border-arc-400/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-sm text-xs leading-relaxed text-ink-400">
            {configured
              ? "Your API key stays in this browser. Corrections and ratings are saved only in your local database."
              : "No key is stored on the server. You can change or remove it any time in Settings."}
          </p>
          <button
            type="button"
            onClick={() => void startSession()}
            disabled={!configured || starting}
            className="hud-btn-gold shrink-0 px-5 py-3"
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
