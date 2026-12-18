import { BookOpen, CornerDownRight, Lightbulb, TriangleAlert, Volume2 } from "lucide-react";

import { categoryLabels } from "@/shared/lib/ai/presets";
import { containsTelugu } from "@/shared/lib/format";
import type { Message } from "@/shared/lib/types";

interface MessageBubbleProps {
  message: Message;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
  onSuggest?: (text: string) => void;
  suggestionsDisabled?: boolean;
}

export function MessageBubble({
  message,
  onSpeak,
  isSpeaking = false,
  onSuggest,
  suggestionsDisabled,
}: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <div className="animate-fade-up flex flex-col items-end gap-1.5">
        <span className="hud-label text-[8px] tracking-[0.24em] text-gold-300/70">
          You {/* Learner */}
        </span>
        <div className="max-w-[88%] rounded-md rounded-br-none border border-gold-400/35 bg-gradient-to-br from-gold-400/[0.16] via-gold-400/[0.07] to-transparent px-4 py-2.5 text-[15px] leading-relaxed text-ink-50 shadow-[0_0_28px_-12px_rgba(217,119,6,0.55)] sm:max-w-[78%]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up min-w-0">
      <div className="relative rounded-md border border-arc-400/14 bg-arc-400/[0.035] px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-arc-400 text-arc-400 shadow-[0_0_8px_rgba(46,215,255,0.8)] animate-pulse-dot" />
            <span className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-arc-300">
              J.A.R.V.I.S.
            </span>
            <span className="hud-label text-[8px] tracking-[0.2em] text-ink-500">Coach</span>
          </div>
          {onSpeak ? (
            <button
              type="button"
              onClick={() => onSpeak(message.content)}
              aria-pressed={isSpeaking}
              className={`inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-all ${
                isSpeaking
                  ? "border-arc-400/45 bg-arc-400/10 text-arc-200"
                  : "border-transparent text-ink-400 hover:border-arc-400/30 hover:bg-arc-400/10 hover:text-arc-200"
              }`}
              title={isSpeaking ? "Stop reading aloud" : "Read this aloud"}
            >
              <Volume2 className={`h-3.5 w-3.5 ${isSpeaking ? "animate-pulse-dot" : ""}`} />
              {isSpeaking ? "Speaking" : "Listen"}
            </button>
          ) : null}
        </div>
        <p className="mt-2 max-w-[64ch] whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-50">
          {message.content}
        </p>
      </div>

      {message.hintTelugu && !containsTelugu(message.hintTelugu) ? (
        <div className="animate-fade-up mt-2.5 rounded-md border border-gold-400/30 bg-gold-400/[0.07] px-3.5 py-2.5">
          <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            <Lightbulb className="h-3.5 w-3.5 drop-shadow-[0_0_6px_rgba(217,119,6,0.7)]" />
            Hint
            <span className="text-gold-300/50">{/* */}</span>
            <span className="text-[11px] tracking-[0.12em] text-gold-300/80">Reply helper</span>
          </p>
          <p className="mt-1 text-sm text-gold-100">{message.hintTelugu}</p>
        </div>
      ) : null}

      {message.correction ? (
        <div className="animate-fade-up mt-2.5 rounded-md border border-ember-400/30 bg-ember-400/[0.07] px-3.5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-ember-300">
              <TriangleAlert className="h-3.5 w-3.5 drop-shadow-[0_0_6px_rgba(239,68,56,0.7)]" />
              Correction
            </p>
            <span className="rounded border border-ember-400/35 bg-ember-400/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ember-200">
              {categoryLabels[message.correction.category]}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-sm leading-relaxed">
            <p className="text-[13px] text-ember-300/85">
              <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-ember-400/80">
                was
              </span>
              <span className="line-through decoration-ember-400/60">
                {message.correction.original}
              </span>
            </p>
            <p className="font-semibold text-ink-50">
              <span className="mr-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-arc-400">
                now
              </span>
              {message.correction.corrected}
            </p>
            {!containsTelugu(message.correction.explanationTelugu) ? (
              <p className="pt-1 text-[13px] text-ink-200">
                {message.correction.explanationTelugu}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {message.newWords.length > 0 ? (
        <div className="animate-fade-up mt-2.5 rounded-md border border-arc-400/22 bg-arc-400/[0.055] px-3.5 py-3">
          <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-arc-200">
            <BookOpen className="h-3.5 w-3.5" />
            New Lexicon
          </p>
          <div className="mt-2 space-y-2">
            {message.newWords.map((word) => (
              <div key={word.term} className="text-sm">
                <p className="text-ink-50">
                  <span className="font-semibold text-arc-100">{word.term}</span>
                  <span className="telugu ml-2 text-[13px] text-arc-200/85">
                    {word.meaningTelugu}
                  </span>
                </p>
                {word.example ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-300">{word.example}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {onSuggest && message.suggestedReplies.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {message.suggestedReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={suggestionsDisabled}
              onClick={() => onSuggest(reply)}
              className="group inline-flex items-center gap-1.5 rounded border border-arc-400/25 bg-arc-900/25 px-2.5 py-1.5 text-left text-[13px] leading-snug text-arc-100 transition-all hover:border-arc-400/70 hover:bg-arc-400/10 hover:shadow-[0_0_18px_-6px_rgba(6,182,212,0.65)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CornerDownRight className="h-3 w-3 shrink-0 text-arc-400/80 transition-transform group-hover:translate-x-0.5" />
              {reply}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
