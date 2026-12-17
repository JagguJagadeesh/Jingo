"use client";

import { useMemo } from "react";
import { Mic, Volume2, ChevronDown, ChevronUp } from "lucide-react";

interface VoiceSelectorProps {
  voice: SpeechSynthesisVoice | null;
  voices: SpeechSynthesisVoice[];
  onChange: (voice: SpeechSynthesisVoice) => void;
  supported: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VoiceSelector({
  voice,
  voices,
  onChange,
  supported,
  open,
  onOpenChange,
}: VoiceSelectorProps) {
  const englishVoices = useMemo(() => voices.filter((v) => /^en[-_]/i.test(v.lang)), [voices]);

  if (!supported || englishVoices.length <= 1) {
    return null;
  }

  const currentLabel = voice ? `${voice.name} (${voice.lang})` : "Auto (system)";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        disabled={!supported}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Select voice"
        className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-all ${
          open
            ? "border-arc-400/70 bg-arc-400/10 text-arc-200 shadow-[0_0_14px_-6px_rgba(46,215,255,0.7)]"
            : "border-arc-400/15 text-ink-400 hover:border-arc-400/45 hover:text-arc-100"
        }`}
      >
        <Volume2 className="h-3.5 w-3.5" />
        <span className="max-w-[160px] truncate">{currentLabel}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />
          <div
            className="fixed z-50 mt-1.5 w-[220px] max-h-48 overflow-y-auto hud-panel scroll-slim animate-fade-in"
            role="listbox"
            aria-label="Available voices"
          >
            <button
              type="button"
              role="option"
              aria-selected={!voice}
              onClick={() => { onChange({ name: "", lang: "" } as SpeechSynthesisVoice); onOpenChange(false); }}
              className={`w-full text-left px-3 py-2 font-mono text-[11px] transition-colors ${
                !voice ? "bg-arc-400/15 text-arc-100" : "text-ink-300 hover:bg-arc-400/10 hover:text-arc-100"
              }`}
            >
              <span className="flex items-center gap-2">
                <Mic className="h-3.5 w-3.5" />
                Auto (system)
              </span>
            </button>
            <div className="hud-line mx-2 my-1" />
            {englishVoices.map((v) => (
              <button
                key={`${v.name}-${v.lang}`}
                type="button"
                role="option"
                aria-selected={voice?.name === v.name && voice?.lang === v.lang}
                onClick={() => { onChange(v); onOpenChange(false); }}
                className={`w-full text-left px-3 py-2 font-mono text-[11px] transition-colors ${
                  voice?.name === v.name && voice?.lang === v.lang
                    ? "bg-arc-400/15 text-arc-100"
                    : "text-ink-300 hover:bg-arc-400/10 hover:text-arc-100"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Mic className="h-3.5 w-3.5" />
                  <span className="max-w-[160px] truncate">{v.name} ({v.lang})</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}