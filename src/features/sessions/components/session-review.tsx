import { CircleCheck, Target } from "lucide-react";
import { SkillBar } from "@/features/progress/components/skill-bar";
import { containsTelugu, overallRating } from "@/shared/lib/format";
import type { SessionRating, SessionSummary } from "@/shared/lib/types";
import { RadialGauge } from "@/shared/ui";

export function SessionSummaryBlock({ summary }: { summary: SessionSummary }) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="hud-label">Debrief {/* Summary */}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-100">{summary.summary}</p>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="rounded-md border border-signal-400/20 bg-signal-400/[0.05] p-4">
          <h3 className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-signal-300">
            <CircleCheck className="h-3.5 w-3.5 drop-shadow-[0_0_6px_rgba(16,185,129,0.6)]" />
            What went well
          </h3>
          {summary.strengths.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {summary.strengths.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-100"
                >
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-signal-400 shadow-[0_0_8px_rgba(60,245,170,0.8)]" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-sm text-ink-300">Keep going — every conversation helps.</p>
          )}
        </div>

        <div className="rounded-md border border-gold-400/20 bg-gold-400/[0.05] p-4">
          <h3 className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            <Target className="h-3.5 w-3.5 drop-shadow-[0_0_6px_rgba(217,119,6,0.6)]" />
            Next time, focus on
          </h3>
          {summary.focusAreas.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {summary.focusAreas.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-100"
                >
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400 shadow-[0_0_8px_rgba(217,119,6,0.8)]" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-sm text-ink-300">
              Try a new topic in your next conversation.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function SessionRatingBlock({ rating }: { rating: SessionRating }) {
  const overall = overallRating(rating);

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="hud-label">Estimated level</h3>
          <div className="mt-3 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded border border-gold-400/50 bg-gold-400/10 shadow-[0_0_28px_-8px_rgba(255,181,58,0.65)]">
              <span className="font-display text-2xl font-bold leading-none text-gold-200 text-glow-gold">
                {rating.estimatedLevel}
              </span>
              <span className="hud-label mt-1 text-[7px] tracking-[0.18em] text-gold-300/80">
                Level
              </span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-ink-300">
              A practice estimate from this conversation, not an exam result. Averaged across
              grammar, vocabulary, fluency and task completion.
            </p>
          </div>
        </div>

        <RadialGauge
          value={overall}
          max={5}
          display={overall.toFixed(1)}
          label="Overall"
          sublabel="/ 5"
          tone="gold"
          size={132}
          className="self-center"
        />
      </div>

      <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <SkillBar label="Grammar" value={rating.grammar} />
        <SkillBar label="Vocabulary" value={rating.vocabulary} />
        <SkillBar label="Fluency" value={rating.fluency} />
        <SkillBar label="Task completion" value={rating.task} />
      </div>

      {!containsTelugu(rating.comment) ? (
        <div className="mt-5 rounded-md border border-arc-400/15 border-l-2 border-l-gold-400/70 bg-gold-400/[0.05] px-3.5 py-3">
          <p className="hud-label mb-1.5 text-[9px] text-gold-300/80">Coach note</p>
          <p className="text-sm leading-relaxed text-gold-100">{rating.comment}</p>
        </div>
      ) : null}
    </div>
  );
}
