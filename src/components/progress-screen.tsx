"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Download, Loader2, RefreshCw } from "lucide-react";

import { SkillBar } from "@/components/skill-bar";
import { apiFetch } from "@/lib/api-client";
import { categoryLabels, levelLabels, modeLabels } from "@/lib/ai/presets";
import { formatDuration, overallRating, relativeTime } from "@/lib/format";
import type { ProgressData } from "@/lib/types";

function errorText(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Could not load your progress.";
}

function SectionHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold text-ink-950">{title}</h2>
      <p className="mt-0.5 text-[13px] text-ink-500">{sub}</p>
    </div>
  );
}

function Stat({
  label,
  value,
  suffix,
  hint,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div className="bg-[#fffdf9] px-4 py-4 sm:px-5 sm:py-5">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="font-display mt-1.5 text-3xl tracking-tight text-ink-950 sm:text-[2rem]">
        {value}
        {suffix ? <span className="ml-1.5 font-sans text-[13px] font-normal text-ink-500">{suffix}</span> : null}
      </p>
      {hint ? <p className="mt-1 text-xs leading-relaxed text-ink-500">{hint}</p> : null}
    </div>
  );
}

export function ProgressScreen() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  async function loadProgress() {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<ProgressData>("/api/progress");
      setData(result);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProgress();
  }, []);

  async function exportData() {
    setExporting(true);
    setError(null);
    try {
      const response = await fetch("/api/export", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not create your backup file.");
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename = match?.[1] ?? `maatalu-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-1/3 animate-pulse rounded-lg bg-cream-100" />
        <div className="h-28 animate-pulse rounded-xl bg-cream-100" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-cream-100" />
          <div className="h-64 animate-pulse rounded-xl bg-cream-100" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <h1 className="font-display text-2xl tracking-tight text-ink-950">Couldn&apos;t load your progress</h1>
        <p className="mt-2 text-sm text-ink-600">{error}</p>
        <button
          type="button"
          onClick={() => void loadProgress()}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-ink-950 px-4 py-2.5 text-sm font-medium text-cream-50 transition-colors hover:bg-ink-800"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  const hasSessions = data.totals.sessions > 0;
  const maxMinutes = Math.max(1, ...data.activity.map((day) => day.minutes));

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-tight text-ink-950">Progress</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-600">
            Every number here comes from your own conversations — saved privately on this computer.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void exportData()}
          disabled={exporting || !hasSessions}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cream-300 bg-white px-3.5 py-2 text-xs font-medium text-ink-700 transition-colors hover:border-teal-600 hover:text-teal-900 disabled:opacity-50"
        >
          {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          {exporting ? "Preparing…" : "Export backup"}
        </button>
      </header>

      {error ? (
        <div className="flex items-start gap-2 rounded-lg border border-coral-200 bg-coral-50/60 px-3 py-2 text-xs text-coral-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {!hasSessions ? (
        <section className="card flex flex-col items-center px-6 py-14 text-center">
          <h2 className="font-display text-2xl tracking-tight text-ink-950">
            Your progress starts with one conversation
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-600">
            Have a short chat with your AI coach. After you finish, you&apos;ll see your practice time, level
            estimate, recurring mistakes and new words here.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Start your first conversation
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <>
          <section className="card overflow-hidden">
            <div className="grid grid-cols-2 gap-px bg-cream-200 sm:grid-cols-4">
              <Stat
                label="Conversations"
                value={data.totals.sessions}
                hint={`${data.totals.completedSessions} completed · ${data.totals.practiceDays} ${
                  data.totals.practiceDays === 1 ? "practice day" : "practice days"
                }`}
              />
              <Stat
                label="Practice time"
                value={data.totals.minutes}
                suffix="min"
                hint={`${data.totals.turns} speaking ${data.totals.turns === 1 ? "turn" : "turns"}`}
              />
              <Stat
                label="Current streak"
                value={data.streak.current}
                suffix={data.streak.current === 1 ? "day" : "days"}
                hint={`Longest: ${data.streak.longest} ${data.streak.longest === 1 ? "day" : "days"}`}
              />
              <Stat
                label="Words kept"
                value={data.totals.vocabulary}
                hint={`${data.totals.words} English words spoken`}
              />
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-[1.05fr_0.95fr]">
            <div className="card p-5 sm:p-6">
              <SectionHead
                title="Level estimate"
                sub="Based on your latest AI-reviewed conversations."
              />

              {data.skills ? (
                <>
                  <div className="mt-5 flex items-center gap-4">
                    <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-lg border border-teal-200 bg-teal-50/60">
                      <span className="font-display text-3xl leading-none text-teal-900">
                        {data.skills.estimatedLevel}
                      </span>
                      <span className="mt-1.5 text-[10px] text-teal-700">estimated</span>
                    </div>
                    <div>
                      <p className="text-[13px] text-ink-600">
                        Average across the last {data.skills.ratedSessions}{" "}
                        {data.skills.ratedSessions === 1 ? "session" : "sessions"}
                      </p>
                      <p className="font-display mt-0.5 text-2xl text-ink-950">
                        {data.skills.overall.toFixed(1)}
                        <span className="font-sans text-sm text-ink-400"> / 5</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
                    <SkillBar label="Grammar" value={data.skills.grammar} />
                    <SkillBar label="Vocabulary" value={data.skills.vocabulary} />
                    <SkillBar label="Fluency" value={data.skills.fluency} />
                    <SkillBar label="Task completion" value={data.skills.task} />
                  </div>

                  <p className="mt-5 text-xs leading-relaxed text-ink-500">
                    A practice estimate from a simple rubric, not an exam certificate. One conversation never defines
                    your level.
                  </p>
                </>
              ) : (
                <p className="mt-4 rounded-lg bg-cream-100/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink-600">
                  Finish a conversation and let the AI create your review. Your level estimate and skill scores will
                  appear here after that.
                </p>
              )}
            </div>

            <div className="card p-5 sm:p-6">
              <SectionHead title="Speaking accuracy" sub="Corrections per 100 English words you spoke." />

              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-display text-4xl tracking-tight text-ink-950">
                  {data.totals.correctionsPer100.toFixed(1)}
                </span>
                <span className="text-[13px] text-ink-500">per 100 words</span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-cream-200 pt-4">
                <div>
                  <p className="text-xs text-ink-500">Words</p>
                  <p className="mt-0.5 text-lg font-medium tabular-nums text-ink-900">{data.totals.words}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">Turns</p>
                  <p className="mt-0.5 text-lg font-medium tabular-nums text-ink-900">{data.totals.turns}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">Fixes</p>
                  <p className="mt-0.5 text-lg font-medium tabular-nums text-ink-900">
                    {data.totals.corrections}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-ink-500">
                A lower number over time generally means fewer corrections were needed for the same amount of
                speaking.
              </p>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <SectionHead title="Daily practice" sub="Minutes practised over the last 14 days." />
              <span className="text-xs text-ink-500">{data.totals.minutes} min in total</span>
            </div>

            <div className="mt-6 flex h-40 items-end gap-1.5 sm:gap-2">
              {data.activity.map((day, index) => {
                const heightPercent =
                  day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxMinutes) * 100)) : 0;
                return (
                  <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                    <div
                      className="flex w-full max-w-8 flex-1 items-end"
                      title={`${day.label}: ${day.minutes} min · ${day.sessions} ${
                        day.sessions === 1 ? "session" : "sessions"
                      }`}
                    >
                      <div
                        className={
                          day.minutes > 0 ? "w-full rounded-t-sm bg-teal-700" : "h-px w-full bg-cream-300"
                        }
                        style={day.minutes > 0 ? { height: `${heightPercent}%` } : undefined}
                      />
                    </div>
                    <span
                      className={`text-[10px] text-ink-400 ${index % 2 === 0 ? "block" : "hidden sm:block"}`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
            <div className="card p-5 sm:p-6">
              <SectionHead title="Mistakes to watch" sub="Patterns from the corrections in your conversations." />

              {data.errors.length === 0 ? (
                <p className="mt-4 text-[13px] leading-relaxed text-ink-500">
                  No recurring corrections recorded yet. As you talk more, patterns will show up here.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-cream-200">
                  {data.errors.slice(0, 6).map((error) => (
                    <div key={error.category} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-ink-950">{categoryLabels[error.category]}</p>
                        <span className="shrink-0 text-xs text-ink-500">
                          {error.count} {error.count === 1 ? "fix" : "fixes"}
                        </span>
                      </div>
                      {error.latest ? (
                        <div className="mt-1.5 text-sm leading-relaxed">
                          <p className="text-[13px] text-coral-700/80">
                            <span className="line-through decoration-coral-400/70">{error.latest.original}</span>
                          </p>
                          <p className="mt-0.5 font-medium text-ink-950">{error.latest.corrected}</p>
                          <p className="telugu mt-1 text-[13px] text-ink-600">
                            {error.latest.explanationTelugu}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5 sm:p-6">
              <SectionHead title="Word bank" sub="Useful words your coach noticed." />

              {data.vocabulary.length === 0 ? (
                <p className="mt-4 text-[13px] leading-relaxed text-ink-500">
                  New words and phrases from your conversations will be saved here with their Telugu meaning.
                </p>
              ) : (
                <div className="scroll-slim mt-4 max-h-[420px] divide-y divide-cream-200 overflow-y-auto pr-2">
                  {data.vocabulary.slice(0, 24).map((word) => (
                    <div key={word.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-medium text-ink-950">{word.term}</p>
                        {word.timesSeen > 1 ? (
                          <span className="shrink-0 text-[11px] text-ink-400">seen {word.timesSeen}×</span>
                        ) : null}
                      </div>
                      <p className="telugu mt-0.5 text-[13px] text-ink-700">{word.meaningTelugu}</p>
                      {word.example ? (
                        <p className="mt-1 text-xs leading-relaxed text-ink-500">{word.example}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <SectionHead
              title="Recent conversations"
              sub="Open any conversation to read the transcript and corrections."
            />

            <div className="mt-2 divide-y divide-cream-200">
              {data.recentSessions.map((item) => (
                <Link
                  key={item.id}
                  href={`/sessions/${item.id}`}
                  className="group -mx-2 block rounded-lg px-2 py-4 transition-colors first:pt-3 hover:bg-cream-50 last:pb-1"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h3 className="text-sm font-semibold text-ink-950 transition-colors group-hover:text-teal-900">
                          {item.topic}
                        </h3>
                        {!item.endedAt ? (
                          <span className="text-[11px] font-medium text-amber-700">In progress</span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
                        {modeLabels[item.mode]} · {levelLabels[item.level].split(" · ")[0]} ·{" "}
                        {relativeTime(item.startedAt)} · {formatDuration(item.durationSeconds)} · {item.turnCount}{" "}
                        {item.turnCount === 1 ? "turn" : "turns"} · {item.correctionCount}{" "}
                        {item.correctionCount === 1 ? "correction" : "corrections"}
                      </p>
                      {item.summary ? (
                        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-600">
                          {item.summary.summary}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 pt-0.5">
                      {item.rating ? (
                        <span className="text-xs font-medium tabular-nums text-ink-700">
                          {item.rating.estimatedLevel} · {overallRating(item.rating).toFixed(1)}/5
                        </span>
                      ) : null}
                      <ArrowRight className="h-3.5 w-3.5 text-ink-300 transition-colors group-hover:text-teal-700" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
