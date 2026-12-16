"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Info, Loader2, Trash2 } from "lucide-react";

import { MessageBubble } from "@/components/message-bubble";
import { SessionRatingBlock, SessionSummaryBlock } from "@/components/session-review";
import { apiFetch } from "@/lib/api-client";
import { loadAiConfig } from "@/lib/client-config";
import { levelLabels, modeLabels } from "@/lib/ai/presets";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { Session, SessionDetail } from "@/lib/types";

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

  async function loadDetail() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<SessionDetail>(`/api/sessions/${id}`);
      setDetail(result);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function finishSession() {
    if (!detail || ending) return;
    setEnding(true);
    setError(null);
    try {
      const config = loadAiConfig();
      const result = await apiFetch<{ session: Session; warning?: string }>(
        `/api/sessions/${detail.session.id}/end`,
        {
          method: "POST",
          body: JSON.stringify({ aiConfig: config ?? undefined }),
        },
      );
      setDetail((current) => (current ? { ...current, session: result.session } : current));
      setWarning(result.warning ?? null);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setEnding(false);
    }
  }

  async function removeSession() {
    if (!detail || deleting) return;
    if (!window.confirm("Delete this conversation and its transcript? Your word bank will stay.")) return;
    setDeleting(true);
    setError(null);
    try {
      await apiFetch<{ ok: boolean }>(`/api/sessions/${detail.session.id}`, { method: "DELETE" });
      router.push("/progress");
      router.refresh();
    } catch (caught) {
      setError(errorText(caught));
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="h-5 w-32 animate-pulse rounded bg-cream-100" />
        <div className="h-80 animate-pulse rounded-xl bg-cream-100" />
        <div className="h-72 animate-pulse rounded-xl bg-cream-100" />
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <h1 className="font-display text-2xl tracking-tight text-ink-950">Couldn&apos;t open this conversation</h1>
        <p className="mt-2 text-sm text-ink-600">{error}</p>
        <Link
          href="/progress"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-ink-950 px-4 py-2.5 text-sm font-medium text-cream-50 transition-colors hover:bg-ink-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to progress
        </Link>
      </div>
    );
  }

  if (!detail) return null;

  const { session, messages } = detail;
  const turns = messages.filter((message) => message.role === "user").length;
  const corrections = messages.filter((message) => message.role === "assistant" && message.correction).length;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/progress"
          className="inline-flex items-center gap-1 rounded-md py-1 text-[13px] text-ink-600 transition-colors hover:text-ink-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Progress
        </Link>
        <button
          type="button"
          onClick={() => void removeSession()}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-500 transition-colors hover:text-coral-700 disabled:opacity-50"
        >
          {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          {deleting ? "Deleting…" : "Delete conversation"}
        </button>
      </div>

      <section className="card p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-500">
          <span>{modeLabels[session.mode]}</span>
          <span aria-hidden>·</span>
          <span>{levelLabels[session.level].split(" · ")[0]}</span>
          {!session.endedAt ? (
            <>
              <span aria-hidden>·</span>
              <span className="font-medium text-amber-700">In progress</span>
            </>
          ) : null}
        </div>
        <h1 className="font-display mt-1.5 text-3xl tracking-tight text-ink-950">{session.topic}</h1>
        <p className="mt-2 text-[13px] text-ink-500">
          {formatDateTime(session.startedAt)} · {formatDuration(session.durationSeconds)} · {turns}{" "}
          {turns === 1 ? "turn" : "turns"} · {corrections} {corrections === 1 ? "correction" : "corrections"}
        </p>

        {error ? (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-coral-200 bg-coral-50/60 px-3 py-2 text-xs text-coral-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}
        {warning ? (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{warning}</p>
          </div>
        ) : null}

        {!session.endedAt ? (
          <div className="mt-5 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] leading-relaxed text-ink-700">
              This conversation wasn&apos;t finished, so there is no review yet. End it now to get a summary and
              rating.
            </p>
            <button
              type="button"
              onClick={() => void finishSession()}
              disabled={ending}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-ink-950 px-3.5 py-2 text-[13px] font-medium text-cream-50 transition-colors hover:bg-ink-800 disabled:opacity-60"
            >
              {ending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {ending ? "Reviewing…" : "Finish & review"}
            </button>
          </div>
        ) : null}

        {session.summary || session.rating || session.endedAt ? (
          <div className="mt-6 space-y-6 border-t border-cream-200 pt-6">
            {session.summary ? <SessionSummaryBlock summary={session.summary} /> : null}
            {session.rating ? (
              <div className={session.summary ? "border-t border-cream-200 pt-6" : undefined}>
                <SessionRatingBlock rating={session.rating} />
              </div>
            ) : session.endedAt ? (
              <p className="text-[13px] text-ink-500">No AI rating was saved for this conversation.</p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card p-5 sm:p-7">
        <div>
          <h2 className="text-base font-semibold text-ink-950">Transcript</h2>
          <p className="mt-0.5 text-[13px] text-ink-500">Every message and correction from this conversation.</p>
        </div>

        {messages.length === 0 ? (
          <p className="mt-4 text-[13px] text-ink-500">This conversation has no messages yet.</p>
        ) : (
          <div className="mt-5 space-y-5">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
          </div>
        )}
      </section>

      <div className="flex justify-center pb-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-cream-300 bg-white px-4 py-2.5 text-sm font-medium text-ink-800 transition-colors hover:border-teal-600 hover:text-teal-900"
        >
          Start a new conversation
        </Link>
      </div>
    </div>
  );
}
