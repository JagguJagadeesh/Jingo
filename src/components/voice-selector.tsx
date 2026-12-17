"use client";

import { ChevronDown, ChevronUp, Volume2 } from "lucide-react";
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useMemo, useRef } from "react";

interface VoiceSelectorProps {
  voice: SpeechSynthesisVoice | null;
  voices: SpeechSynthesisVoice[];
  onChange: (voice: SpeechSynthesisVoice | null) => void;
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
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const englishVoices = useMemo(() => {
    const seen = new Set<string>();
    return voices.filter((item) => {
      if (!/^en[-_]/i.test(item.lang)) return false;
      const key = `${item.name}|${item.lang}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [voices]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };
    const handleFocusIn = (event: FocusEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const selected =
      menuRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]') ??
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]');
    selected?.focus();
  }, [open]);

  if (!supported || englishVoices.length <= 1) {
    return null;
  }

  const currentLabel = voice ? `${voice.name} (${voice.lang})` : "Auto (system)";

  function selectVoice(nextVoice: SpeechSynthesisVoice | null) {
    onChange(nextVoice);
    onOpenChange(false);
    triggerRef.current?.focus();
  }

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = currentIndex;
    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;
    items[nextIndex]?.focus();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => onOpenChange(!open)}
        disabled={!supported}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? "voice-selector-menu" : undefined}
        aria-label={`Select voice (current: ${currentLabel})`}
        title={currentLabel}
        className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-all ${
          open
            ? "border-arc-400/70 bg-arc-400/10 text-arc-200 shadow-[0_0_14px_-6px_rgba(46,215,255,0.7)]"
            : "border-arc-400/15 text-ink-400 hover:border-arc-400/45 hover:text-arc-100"
        }`}
      >
        <Volume2 className="h-3.5 w-3.5 shrink-0" />
        <span className="max-w-[120px] truncate normal-case tracking-normal sm:max-w-[160px]">
          {currentLabel}
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        )}
      </button>

      {open ? (
        <div
          ref={menuRef}
          id="voice-selector-menu"
          role="menu"
          aria-label="Available voices"
          onKeyDown={handleMenuKeyDown}
          className="scroll-slim hud-panel absolute right-0 top-[calc(100%+0.4rem)] z-50 max-h-64 w-64 max-w-[calc(100vw-2.5rem)] overflow-y-auto p-1 animate-fade-in"
        >
          <button
            type="button"
            role="menuitemradio"
            aria-checked={!voice}
            onClick={() => selectVoice(null)}
            className={`flex w-full items-center gap-2 rounded px-2.5 py-2 text-left font-mono text-[11px] transition-colors ${
              !voice
                ? "bg-arc-400/15 text-arc-100"
                : "text-ink-300 hover:bg-arc-400/10 hover:text-arc-100"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
            Auto (system)
          </button>
          <div className="hud-line mx-2 my-1" />
          {englishVoices.map((item) => {
            const selected = voice?.name === item.name && voice?.lang === item.lang;
            return (
              <button
                key={`${item.name}-${item.lang}`}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => selectVoice(item)}
                className={`flex w-full items-center gap-2 rounded px-2.5 py-2 text-left font-mono text-[11px] transition-colors ${
                  selected
                    ? "bg-arc-400/15 text-arc-100"
                    : "text-ink-300 hover:bg-arc-400/10 hover:text-arc-100"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" title={`${item.name} (${item.lang})`}>
                  {item.name} ({item.lang})
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
