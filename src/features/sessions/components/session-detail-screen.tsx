"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Info,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ArcReactor } from "@/shared/ui";
import { MessageBubble } from "@/features/talk/components/message-bubble";
import {
  SessionRatingBlock,
  SessionSummaryBlock,
} from "@/features/sessions/components/session-review";
import { levelLabels, modeLabels } from "@/shared/lib/ai/presets";
import { apiFetch } from "@/shared/lib/api-client";
import { loadAiConfig } from "@/shared/lib/client-config";
import { formatCompactDuration, formatDateTime, formatDuration } from "@/shared/lib/format";
import type { Session, SessionDetail } from "@/shared/lib/types";

function errorText(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Something went wrong.";
}

export function SessionDetailScreen() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id ?? "");

  const [detail, setDetail] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const requestRef = useRef(0);

  const loadDetail = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    if (!id) {
      setDetail(null);
      setError("This conversation could not be found.");
      setLoading(false);
      return;
    }
    setDetail(null);
    setLoading(true);
    setError(null);
    setWarning(null);
    try {
      const result = await apiFetch<SessionDetail>(`/api/sessions/${id}`);
      if (requestRef.current === requestId) setDetail(result);
    } catch (caught) {
      if (requestRef.current === requestId) setError(errorText(caught));
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  async function finishSession() {
    if (!detail || ending || deleting) return;
    const sessionId = detail.session.id;
    setEnding(true);
    setError(null);
    try {
      const config = loadAiConfig();
      const result = await apiFetch<{ session: Session; warning?: string }>(
        `/api/sessions/${sessionId}/end`,
        {
          method: "POST",
          body: JSON.stringify({ aiConfig: config ?? undefined }),
        }
      );
      setDetail((current) =>
        current && current.session.id === sessionId
          ? { ...current, session: result.session }
          : current
      );
      setWarning(result.warning ?? null);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setEnding(false);
    }
  }

  async function removeSession() {
    if (!detail || deleting || ending) return;
    if (!window.confirm("Delete this conversation and its transcript? Your word bank will stay."))
      return;
    const sessionId = detail.session.id;
    setDeleting(true);
    setError(null);
    try {
      await apiFetch<{ ok: boolean }>(`/api/sessions/${sessionId}`, { method: "DELETE" });
      router.push("/progress");
      router.refresh();
    } catch (caught) {
      setError(errorText(caught));
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="hud-skeleton h-8 w-40" />
        <div className="hud-skeleton h-80 w-full" />
        <div className="hud-skeleton h-72 w-full" />
      </div>
    );
  }

  if (error && !detail) {
    return (
      <section className="hud-panel mx-auto max-w-md p-8 text-center" role="alert">
        <div className="mx-auto flex justify-center opacity-80">
          <ArcReactor size={72} />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold tracking-wide text-ink-50">
          Couldn&apos;t open this conversation
        </h1>
        <p className="mt-2 text-sm text-ink-300">{error}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDetail()}
            className="hud-btn-primary px-4 py-2.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </button>
          <Link href="/progress" className="hud-btn-ghost px-4 py-2.5">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to progress
          </Link>
        </div>
      </section>
    );
  }

  if (!detail) return null;

  const { session, messages } = detail;
  const turns = messages.filter((message) => message.role === "user").length;
  const corrections = messages.filter(
    (message) => message.role === "assistant" && message.correction
  ).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/progress"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-300 transition-colors hover:text-arc-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Progress
        </Link>
        <button
          type="button"
          onClick={() => void removeSession()}
          disabled={deleting || ending}
          className="inline-flex items-center gap-1.5 rounded border border-transparent px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-400 transition-all hover:border-ember-400/35 hover:bg-ember-400/[0.07] hover:text-ember-300 disabled:opacity-50"
        >
          {deleting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          {deleting ? "Deleting…" : "Delete conversation"}
        </button>
      </div>

      <section className="hud-panel animate-fade-up relative overflow-hidden p-5 [animation-delay:60ms] sm:p-8">
        <span className="scanline" aria-hidden />
        <div className="pointer-events-none absolute -right-10 -top-10 hidden opacity-25 sm:block">
          <ArcReactor size={190} />
        </div>
        <div className="relative">
          <p className="hud-label flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{modeLabels[session.mode]}</span>
            <span className="text-ink-600">{/* */}</span>
            <span>{levelLabels[session.level].split(" · ")[0]}</span>
            {!session.endedAt ? (
              <>
                <span className="text-ink-600">{/* */}</span>
                <span className="text-gold-300">In progress</span>
              </>
            ) : null}
          </p>
          <h1 className="mt-3 max-w-xl font-display text-2xl font-bold tracking-wide text-ink-50 sm:text-[2rem]">
            {session.topic}
          </h1>
          <p className="mt-2 font-mono text-xs text-ink-400">
            {formatDateTime(session.startedAt)} · {formatDuration(session.durationSeconds)} ·{" "}
            {turns} {turns === 1 ? "turn" : "turns"} · {corrections}{" "}
            {corrections === 1 ? "correction" : "corrections"}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded border border-arc-400/14 bg-arc-400/[0.04] px-3 py-3">
              <p className="font-display text-2xl font-bold leading-none text-arc-200 text-glow-arc">
                {turns}
              </p>
              <p className="hud-label mt-2 text-[8px] tracking-[0.16em] text-ink-400">Your turns</p>
            </div>
            <div className="rounded border border-gold-400/18 bg-gold-400/[0.05] px-3 py-3">
              <p className="font-display text-2xl font-bold leading-none text-gold-300 text-glow-gold">
                {corrections}
              </p>
              <p className="hud-label mt-2 text-[8px] tracking-[0.16em] text-ink-400">
                Corrections
              </p>
            </div>
            <div className="rounded border border-arc-400/14 bg-arc-400/[0.04] px-3 py-3">
              <p className="font-display text-2xl font-bold leading-none text-arc-200 text-glow-arc">
                {formatCompactDuration(session.durationSeconds)}
              </p>
              <p className="hud-label mt-2 text-[8px] tracking-[0.16em] text-ink-400">
                Practice time
              </p>
            </div>
          </div>

          {error ? (
            <div className="hud-callout hud-callout-ember mt-5" role="alert">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>{error}</p>
            </div>
          ) : null}
          {warning ? (
            <div className="hud-callout hud-callout-gold mt-5" role="status">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>{warning}</p>
            </div>
          ) : null}

          {!session.endedAt ? (
            <div className="mt-5 flex flex-col gap-3 rounded border border-gold-400/30 bg-gold-400/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-relaxed text-gold-100/90">
                This conversation wasn&apos;t finished, so there is no review yet. End it now to
                save a summary and, if your AI settings are available, a rating.
              </p>
              <button
                type="button"
                onClick={() => void finishSession()}
                disabled={ending || deleting}
                className="hud-btn-gold shrink-0 px-4 py-2.5"
              >
                {ending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {ending ? "Reviewing…" : "Finish & review"}
              </button>
            </div>
          ) : null}

          {session.summary || session.rating || session.endedAt ? (
            <div className="mt-6 space-y-6 border-t border-arc-400/10 pt-6">
              {session.summary ? <SessionSummaryBlock summary={session.summary} /> : null}
              {session.rating ? (
                <div className={session.summary ? "border-t border-arc-400/10 pt-6" : undefined}>
                  <SessionRatingBlock rating={session.rating} />
                </div>
              ) : session.endedAt ? (
                <p className="rounded border border-arc-400/15 bg-abyss/60 px-3.5 py-3 text-[13px] text-ink-300">
                  No AI rating was saved for this conversation.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="hud-panel animate-fade-up overflow-hidden p-5 [animation-delay:120ms] sm:p-7">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="h-4 w-4 text-arc-400" />
          <div>
            <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-arc-200">
              <span className="mr-2 text-arc-400/70">{/* */}</span>
              Transcript
            </h2>
            <p className="mt-1 text-[13px] text-ink-300">
              Every message and correction from this conversation.
            </p>
          </div>
        </div>

        {messages.length === 0 ? (
          <p className="mt-4 text-[13px] text-ink-400">This conversation has no messages yet.</p>
        ) : (
          <div className="mt-5 space-y-6">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
          </div>
        )}
      </section>

      <div className="flex justify-center pb-2">
        <Link href="/" className="hud-btn-primary px-5 py-3">
          Start a new conversation
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
