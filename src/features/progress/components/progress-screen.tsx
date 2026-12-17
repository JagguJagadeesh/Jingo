"use client";

import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  Download,
  Flame,
  Gauge,
  Loader2,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { ArcReactor, RadialGauge } from "@/shared/ui";
import { SkillBar } from "@/features/progress/components/skill-bar";
import { categoryLabels, levelLabels, modeLabels } from "@/shared/lib/ai/presets";
import { apiFetch } from "@/shared/lib/api-client";
import { formatDuration, overallRating, relativeTime } from "@/shared/lib/format";
import type { ProgressData } from "@/shared/lib/types";

function errorText(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Could not load your progress.";
}

function SectionHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-arc-200">
        <span className="text-arc-400/70">{/* */}</span>
        {title}
      </h2>
      <p className="mt-1 text-[13px] text-ink-300">{sub}</p>
    </div>
  );
}

function Stat({
  label,
  value,
  suffix,
  hint,
  icon: Icon,
  tone = "arc",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  hint?: string;
  icon: typeof Activity;
  tone?: "arc" | "gold" | "signal";
}) {
  const toneText =
    tone === "gold"
      ? "text-gold-300 text-glow-gold"
      : tone === "signal"
        ? "text-signal-300"
        : "text-arc-200 text-glow-arc";
  const iconTone =
    tone === "gold" ? "text-gold-400" : tone === "signal" ? "text-signal-400" : "text-arc-400";
  return (
    <div className="bg-abyss/55 px-4 py-4 sm:px-5 sm:py-5">
      <div className="flex items-center justify-between gap-2">
        <p className="hud-label text-[9px] tracking-[0.18em] text-ink-400">{label}</p>
        <Icon className={`h-3.5 w-3.5 ${iconTone}`} />
      </div>
      <p
        className={`mt-2.5 font-display text-3xl font-bold leading-none tabular-nums sm:text-[2rem] ${toneText}`}
      >
        {value}
        {suffix ? (
          <span className="ml-2 font-sans text-[13px] font-normal text-ink-400">{suffix}</span>
        ) : null}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-ink-400">{hint}</p> : null}
    </div>
  );
}

export function ProgressScreen() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const requestRef = useRef(0);

  const loadProgress = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<ProgressData>("/api/progress");
      if (requestRef.current === requestId) setData(result);
    } catch (caught) {
      if (requestRef.current === requestId) setError(errorText(caught));
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  async function exportData() {
    setExporting(true);
    setError(null);
    try {
      const response = await fetch("/api/export", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not create your backup file.");
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename = match?.[1] ?? `jingo-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : "Could not create your backup file. Please try again."
      );
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="hud-skeleton h-20 w-2/3" />
        <div className="hud-skeleton h-32 w-full" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="hud-skeleton h-72" />
          <div className="hud-skeleton h-72" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <section className="hud-panel mx-auto max-w-md p-8 text-center">
        <div className="mx-auto flex justify-center opacity-80">
          <ArcReactor size={72} />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold tracking-wide text-ink-50">
          Couldn&apos;t load your progress
        </h1>
        <p className="mt-2 text-sm text-ink-300">{error}</p>
        <button
          type="button"
          onClick={() => void loadProgress()}
          className="hud-btn-primary mt-5 px-4 py-2.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      </section>
    );
  }

  if (!data) return null;

  const hasSessions = data.totals.sessions > 0;
  const canExport = hasSessions || data.totals.vocabulary > 0;
  const maxMinutes = Math.max(1, ...data.activity.map((day) => day.minutes));

  return (
    <div className="space-y-6">
      <header className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="hud-label flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-arc-400 shadow-[0_0_8px_#2ed7ff] animate-pulse-dot" />
            Telemetry {/* Progress Core */}
          </p>
          <h1 className="mt-2.5 font-display text-2xl font-bold tracking-wide text-ink-50 sm:text-3xl">
            Your <span className="text-arc-300 text-glow-arc">progress</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-300">
            Every number here comes from your own conversations — saved privately on this computer.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void exportData()}
          disabled={exporting || !canExport}
          className="hud-btn-ghost px-4 py-2.5"
        >
          {exporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          {exporting ? "Preparing…" : "Export backup"}
        </button>
      </header>

      {error ? (
        <div className="hud-callout hud-callout-ember animate-fade-in" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {!hasSessions ? (
        <section className="hud-panel animate-fade-up relative flex flex-col items-center overflow-hidden px-6 py-14 text-center">
          <span className="scanline" aria-hidden />
          <ArcReactor size={128} className="opacity-90" />
          <p className="hud-label mt-6">System idle {/* Awaiting first session */}</p>
          <h2 className="mt-3 max-w-md font-display text-xl font-bold tracking-wide text-ink-50 sm:text-2xl">
            Your progress starts with one conversation
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-300">
            Have a short chat with your AI coach. After you finish, you&apos;ll see your practice
            time, level estimate, recurring mistakes and new words here.
          </p>
          <Link href="/" className="hud-btn-gold mt-6 px-5 py-2.5">
            Start your first conversation
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <>
          <section className="hud-panel animate-fade-up overflow-hidden [animation-delay:60ms]">
            <div className="grid grid-cols-2 gap-px bg-arc-400/10 sm:grid-cols-4">
              <Stat
                icon={Activity}
                label="Conversations"
                value={data.totals.sessions}
                hint={`${data.totals.completedSessions} completed · ${data.totals.practiceDays} ${
                  data.totals.practiceDays === 1 ? "practice day" : "practice days"
                }`}
              />
              <Stat
                icon={Gauge}
                label="Practice time"
                value={data.totals.minutes}
                suffix="min"
                hint={`${data.totals.turns} speaking ${data.totals.turns === 1 ? "turn" : "turns"}`}
              />
              <Stat
                icon={Flame}
                tone="gold"
                label="Current streak"
                value={data.streak.current}
                suffix={data.streak.current === 1 ? "day" : "days"}
                hint={`Longest: ${data.streak.longest} ${data.streak.longest === 1 ? "day" : "days"}`}
              />
              <Stat
                icon={BookOpen}
                tone="signal"
                label="Words kept"
                value={data.totals.vocabulary}
                hint={`${data.totals.words} English words spoken`}
              />
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-[1.05fr_0.95fr]">
            <div className="hud-panel animate-fade-up overflow-hidden p-5 [animation-delay:100ms] sm:p-6">
              <span className="scanline" aria-hidden />
              <SectionHead
                title="Level estimate"
                sub="Based on your latest AI-reviewed conversations."
              />

              {data.skills ? (
                <>
                  <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                    <RadialGauge
                      value={data.skills.overall}
                      max={5}
                      display={data.skills.overall.toFixed(1)}
                      label="Overall"
                      sublabel="/ 5"
                      tone="gold"
                      size={136}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded border border-gold-400/50 bg-gold-400/10 shadow-[0_0_28px_-8px_rgba(255,181,58,0.65)]">
                          <span className="font-display text-2xl font-bold leading-none text-gold-200 text-glow-gold">
                            {data.skills.estimatedLevel}
                          </span>
                          <span className="hud-label mt-1 text-[7px] tracking-[0.18em] text-gold-300/80">
                            Level
                          </span>
                        </div>
                        <div>
                          <p className="hud-label text-[9px] text-ink-400">Estimated level</p>
                          <p className="mt-1 text-[13px] leading-snug text-ink-200">
                            Average across the last{" "}
                            <span className="font-semibold text-arc-200">
                              {data.skills.ratedSessions}
                            </span>{" "}
                            {data.skills.ratedSessions === 1 ? "session" : "sessions"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 grid gap-x-6 gap-y-3.5">
                        <SkillBar label="Grammar" value={data.skills.grammar} />
                        <SkillBar label="Vocabulary" value={data.skills.vocabulary} />
                        <SkillBar label="Fluency" value={data.skills.fluency} />
                        <SkillBar label="Task completion" value={data.skills.task} />
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 text-xs leading-relaxed text-ink-400">
                    A practice estimate from a simple rubric, not an exam certificate. One
                    conversation never defines your level.
                  </p>
                </>
              ) : (
                <p className="mt-4 rounded border border-arc-400/12 bg-arc-400/[0.035] px-3.5 py-3 text-[13px] leading-relaxed text-ink-300">
                  Finish a conversation and let the AI create your review. Your level estimate and
                  skill scores will appear here after that.
                </p>
              )}
            </div>

            <div className="hud-panel animate-fade-up overflow-hidden p-5 [animation-delay:140ms] sm:p-6">
              <SectionHead
                title="Speaking accuracy"
                sub="Corrections per 100 English words you spoke."
              />

              <div className="mt-5 flex flex-wrap items-baseline gap-2">
                <span className="font-display text-4xl font-bold tracking-tight text-arc-200 text-glow-arc">
                  {data.totals.correctionsPer100.toFixed(1)}
                </span>
                <span className="text-[13px] text-ink-400">per 100 words</span>
              </div>

              <div className="mt-5 h-1.5 overflow-hidden rounded-full border border-arc-400/10 bg-arc-400/[0.06]">
                <div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-arc-600 via-arc-400 to-gold-300 shadow-[0_0_12px_rgba(46,215,255,0.6)] animate-bar-grow"
                  style={{ width: `${Math.min(100, Math.max(4, data.totals.correctionsPer100))}%` }}
                />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-arc-400/10 pt-4">
                <div>
                  <p className="hud-label text-[8px] text-ink-400">Words</p>
                  <p className="mt-1 font-display text-lg font-semibold tabular-nums text-ink-50">
                    {data.totals.words}
                  </p>
                </div>
                <div>
                  <p className="hud-label text-[8px] text-ink-400">Turns</p>
                  <p className="mt-1 font-display text-lg font-semibold tabular-nums text-ink-50">
                    {data.totals.turns}
                  </p>
                </div>
                <div>
                  <p className="hud-label text-[8px] text-ink-400">Fixes</p>
                  <p className="mt-1 font-display text-lg font-semibold tabular-nums text-ember-300">
                    {data.totals.corrections}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-ink-400">
                A lower number over time generally means fewer corrections were needed for the same
                amount of speaking.
              </p>
            </div>
          </section>

          <section className="hud-panel animate-fade-up overflow-hidden p-5 [animation-delay:180ms] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <SectionHead title="Daily practice" sub="Minutes practised over the last 14 days." />
              <span className="rounded border border-arc-400/20 bg-arc-400/[0.06] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-arc-200">
                {data.totals.minutes} min total
              </span>
            </div>

            <fieldset
              className="hud-grid-bg mt-6 flex h-44 items-end gap-1.5 rounded border border-arc-400/10 px-2 pb-2 pt-3 sm:gap-2 sm:px-3"
              aria-label="Daily practice minutes over the last 14 days"
            >
              {data.activity.map((day, index) => {
                const heightPercent =
                  day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxMinutes) * 100)) : 0;
                const daySummary = `${day.label}: ${day.minutes} min · ${day.sessions} ${
                  day.sessions === 1 ? "session" : "sessions"
                }`;
                return (
                  <div
                    key={day.date}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <div
                      className="flex w-full max-w-8 flex-1 items-end"
                      title={daySummary}
                      role="img"
                      aria-label={daySummary}
                    >
                      {day.minutes > 0 ? (
                        <div
                          className="w-full rounded-t-sm bg-gradient-to-t from-arc-700 via-arc-400 to-arc-200 shadow-[0_0_14px_-2px_rgba(46,215,255,0.7)] transition-all duration-300 hover:from-gold-600 hover:via-gold-400 hover:to-gold-200 hover:shadow-[0_0_16px_-2px_rgba(255,181,58,0.8)] animate-bar-rise"
                          style={{ height: `${heightPercent}%`, animationDelay: `${index * 35}ms` }}
                        />
                      ) : (
                        <div className="h-px w-full bg-arc-400/25" />
                      )}
                    </div>
                    <span
                      className={`font-mono text-[9px] uppercase tracking-wider text-ink-400 ${
                        index % 2 === 0 ? "block" : "hidden sm:block"
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </fieldset>
          </section>

          <section className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
            <div className="hud-panel animate-fade-up flex flex-col p-5 [animation-delay:220ms] sm:p-6">
              <SectionHead
                title="Mistakes to watch"
                sub="Patterns from the corrections in your conversations."
              />

              {data.errors.length === 0 ? (
                <p className="mt-4 text-[13px] leading-relaxed text-ink-400">
                  No recurring corrections recorded yet. As you talk more, patterns will show up
                  here.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-arc-400/10">
                  {data.errors.slice(0, 6).map((error) => (
                    <div key={error.category} className="py-4 first:pt-1 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-ember-400 shadow-[0_0_8px_#ff6b5b]" />
                          {categoryLabels[error.category]}
                        </p>
                        <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ink-400">
                          {error.count} {error.count === 1 ? "fix" : "fixes"}
                        </span>
                      </div>
                      {error.latest ? (
                        <div className="mt-2 text-sm leading-relaxed">
                          <p className="text-[13px] text-ember-300/80">
                            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-ember-400/70">
                              was
                            </span>
                            <span className="line-through decoration-ember-400/60">
                              {error.latest.original}
                            </span>
                          </p>
                          <p className="mt-1 font-semibold text-ink-50">
                            <span className="mr-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-arc-400">
                              now
                            </span>
                            {error.latest.corrected}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hud-panel animate-fade-up flex flex-col p-5 [animation-delay:260ms] sm:p-6">
              <SectionHead title="Word bank" sub="Useful words your coach noticed." />

              {data.vocabulary.length === 0 ? (
                <p className="mt-4 text-[13px] leading-relaxed text-ink-400">
                  New words and phrases from your conversations will be saved here with example
                  sentences.
                </p>
              ) : (
                <div className="scroll-slim mt-4 max-h-[420px] divide-y divide-arc-400/10 overflow-y-auto pr-2">
                  {data.vocabulary.slice(0, 24).map((word) => (
                    <div key={word.id} className="py-3 first:pt-1 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-arc-100">{word.term}</p>
                        {word.timesSeen > 1 ? (
                          <span className="shrink-0 rounded border border-arc-400/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-400">
                            seen {word.timesSeen}×
                          </span>
                        ) : null}
                      </div>
                      {word.example ? (
                        <p className="mt-1 text-xs leading-relaxed text-ink-400">{word.example}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="hud-panel animate-fade-up overflow-hidden p-5 [animation-delay:300ms] sm:p-6">
            <SectionHead
              title="Recent conversations"
              sub="Open any conversation to read the transcript and corrections."
            />

            <div className="mt-3 divide-y divide-arc-400/10">
              {data.recentSessions.map((item) => (
                <Link
                  key={item.id}
                  href={`/sessions/${item.id}`}
                  className="group -mx-2 block rounded px-2 py-4 transition-all first:pt-3 hover:bg-arc-400/[0.045] last:pb-1"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h3 className="font-display text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-50 transition-colors group-hover:text-arc-200">
                          {item.topic}
                        </h3>
                        {!item.endedAt ? (
                          <span className="rounded border border-gold-400/35 bg-gold-400/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-gold-300">
                            In progress
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink-400">
                        {modeLabels[item.mode]} · {levelLabels[item.level].split(" · ")[0]} ·{" "}
                        {relativeTime(item.startedAt)} · {formatDuration(item.durationSeconds)} ·{" "}
                        {item.turnCount} {item.turnCount === 1 ? "turn" : "turns"} ·{" "}
                        {item.correctionCount}{" "}
                        {item.correctionCount === 1 ? "correction" : "corrections"}
                      </p>
                      {item.summary ? (
                        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-300">
                          {item.summary.summary}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 pt-0.5">
                      {item.rating ? (
                        <span className="rounded border border-gold-400/30 bg-gold-400/[0.07] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-gold-200">
                          {item.rating.estimatedLevel} · {overallRating(item.rating).toFixed(1)}/5
                        </span>
                      ) : null}
                      <ArrowRight className="h-3.5 w-3.5 text-ink-500 transition-all group-hover:translate-x-0.5 group-hover:text-arc-300" />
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

