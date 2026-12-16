import { Check, Target } from "lucide-react";

import { SkillBar } from "@/components/skill-bar";
import { overallRating } from "@/lib/format";
import type { SessionRating, SessionSummary } from "@/lib/types";

export function SessionSummaryBlock({ summary }: { summary: SessionSummary }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-[13px] font-semibold text-ink-500">Summary</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-800">{summary.summary}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="text-[13px] font-semibold text-teal-800">What went well</h3>
          {summary.strengths.length > 0 ? (
            <ul className="mt-2.5 space-y-2">
              {summary.strengths.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-ink-800">
                  <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-teal-700" strokeWidth={2.4} />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-500">Keep going — every conversation helps.</p>
          )}
        </div>
        <div>
          <h3 className="text-[13px] font-semibold text-amber-800">Next time, focus on</h3>
          {summary.focusAreas.length > 0 ? (
            <ul className="mt-2.5 space-y-2">
              {summary.focusAreas.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-ink-800">
                  <Target className="mt-1 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-500">Try a new topic in your next conversation.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function SessionRatingBlock({ rating }: { rating: SessionRating }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[13px] font-semibold text-ink-500">Estimated level</h3>
          <p className="mt-0.5 text-xs text-ink-500">
            A practice estimate from this conversation, not an exam result.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-ink-300 px-2.5 py-1 text-sm font-semibold text-ink-950">
            {rating.estimatedLevel}
          </span>
          <span className="text-sm font-medium tabular-nums text-ink-900">
            {overallRating(rating).toFixed(1)}
            <span className="font-normal text-ink-400"> / 5</span>
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
        <SkillBar label="Grammar" value={rating.grammar} />
        <SkillBar label="Vocabulary" value={rating.vocabulary} />
        <SkillBar label="Fluency" value={rating.fluency} />
        <SkillBar label="Task completion" value={rating.task} />
      </div>

      <p className="telugu mt-5 rounded-lg bg-cream-100/70 px-3.5 py-3 text-sm text-ink-800">{rating.comment}</p>
    </div>
  );
}
