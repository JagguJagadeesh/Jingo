import { Lightbulb, Volume2 } from "lucide-react";

import { categoryLabels } from "@/lib/ai/presets";
import type { Message } from "@/lib/types";

interface MessageBubbleProps {
  message: Message;
  onSpeak?: (text: string) => void;
  onSuggest?: (text: string) => void;
  suggestionsDisabled?: boolean;
}

export function MessageBubble({ message, onSpeak, onSuggest, suggestionsDisabled }: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <div className="fade-in flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-ink-950 px-4 py-2.5 text-[15px] leading-relaxed text-cream-50 sm:max-w-[75%]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-semibold text-ink-500">Coach</p>
        {onSpeak ? (
          <button
            type="button"
            onClick={() => onSpeak(message.content)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-ink-400 transition-colors hover:text-teal-800"
            title="Read this aloud"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Listen
          </button>
        ) : null}
      </div>
      <p className="mt-1 max-w-[62ch] whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-900">
        {message.content}
      </p>

      {message.hintTelugu ? (
        <div className="mt-3 rounded-r-md border-l-2 border-amber-500/70 bg-amber-50/60 py-2 pl-3.5 pr-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <Lightbulb className="h-3.5 w-3.5" />
            Hint · సూచన
          </p>
          <p className="telugu mt-1 text-sm text-amber-900">{message.hintTelugu}</p>
        </div>
      ) : null}

      {message.correction ? (
        <div className="mt-3 rounded-r-md border-l-2 border-coral-500 bg-coral-50/60 py-2.5 pl-3.5 pr-3">
          <p className="text-xs text-coral-700">
            <span className="font-semibold">Correction</span>
            <span className="text-coral-600/80"> · {categoryLabels[message.correction.category]}</span>
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-coral-700/80">
            <span className="line-through decoration-coral-400/70">{message.correction.original}</span>
          </p>
          <p className="mt-0.5 text-sm font-medium leading-relaxed text-ink-950">{message.correction.corrected}</p>
          <p className="telugu mt-1.5 text-[13px] text-ink-700">{message.correction.explanationTelugu}</p>
        </div>
      ) : null}

      {message.newWords.length > 0 ? (
        <div className="mt-3 rounded-r-md border-l-2 border-teal-600/60 bg-teal-50/50 py-2.5 pl-3.5 pr-3">
          <p className="text-xs font-semibold text-teal-800">New words</p>
          <div className="mt-1.5 space-y-1.5">
            {message.newWords.map((word, index) => (
              <div key={`${word.term}-${index}`} className="text-sm">
                <p className="text-ink-900">
                  <span className="font-medium">{word.term}</span>
                  <span className="telugu ml-2 text-[13px] text-ink-600">— {word.meaningTelugu}</span>
                </p>
                {word.example ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{word.example}</p>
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
              className="rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 text-left text-[13px] text-ink-700 transition-colors hover:border-teal-600 hover:text-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {reply}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
