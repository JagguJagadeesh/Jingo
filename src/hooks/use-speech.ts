"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type SpeechResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type SpeechEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechResultLike>;
};

type SpeechErrorEventLike = { error?: string };

type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
};

type RecognitionConstructor = new () => RecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

const MAX_INTERIM_LENGTH = 500;
const FINAL_DEBOUNCE_MS = 150;
const STOP_FALLBACK_MS = 900;
const VOICE_KEY = "maatalu.voice.v1";

function speechErrorMessage(code?: string, isMobileSafari = false): string {
  if (isMobileSafari && (code === "not-allowed" || code === "service-not-allowed")) {
    return "iOS requires a tap to start. Tap the mic button, then speak immediately.";
  }
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Allow it in your browser, or type your reply instead.";
    case "no-speech":
      return "I didn't hear anything. Tap the mic and try again.";
    case "audio-capture":
      return "No microphone was found. Check your device, or type your reply instead.";
    case "network":
      return "Speech recognition needs an internet connection. You can type instead.";
    case "language-not-supported":
      return "English speech recognition is not supported in this browser. Please type instead.";
    default:
      return "Voice input stopped. You can try again or type your reply.";
  }
}

function detectMobileSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent;
  const appleMobile = /iPad|iPhone|iPod/.test(ua);
  const iPadDesktopMode = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return appleMobile || iPadDesktopMode;
}

function detachRecognition(recognition: RecognitionLike, action: "abort" | "stop" = "abort") {
  recognition.onend = null;
  recognition.onerror = null;
  recognition.onresult = null;
  try {
    if (action === "abort") recognition.abort();
    else recognition.stop();
  } catch {
    // It may already have stopped.
  }
}

function englishVoicesFrom(allVoices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const seen = new Set<string>();
  const result: SpeechSynthesisVoice[] = [];
  for (const voice of allVoices) {
    if (!/^en[-_]/i.test(voice.lang)) continue;
    const key = `${voice.name}|${voice.lang}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(voice);
  }
  return result.sort((a, b) => {
    const aIndian = /^en[-_]IN/i.test(a.lang) ? 0 : 1;
    const bIndian = /^en[-_]IN/i.test(b.lang) ? 0 : 1;
    return aIndian - bIndian || a.name.localeCompare(b.name);
  });
}

export function useSpeechRecognition(onFinal: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isMobileSafari] = useState(() => detectMobileSafari());

  const recognitionRef = useRef<RecognitionLike | null>(null);
  const listeningRef = useRef(false);
  const mountedRef = useRef(true);
  const onFinalRef = useRef(onFinal);
  const debounceTimerRef = useRef<number | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);
  const pendingFinalRef = useRef("");

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const clearDebounceTimer = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const clearStopFallbackTimer = useCallback(() => {
    if (stopFallbackTimerRef.current !== null) {
      window.clearTimeout(stopFallbackTimerRef.current);
      stopFallbackTimerRef.current = null;
    }
  }, []);

  const flushPendingFinal = useCallback(() => {
    clearDebounceTimer();
    const text = pendingFinalRef.current.trim();
    pendingFinalRef.current = "";
    if (text && mountedRef.current) {
      onFinalRef.current(text);
    }
  }, [clearDebounceTimer]);

  useEffect(() => {
    mountedRef.current = true;
    const speechWindow = window as SpeechWindow;
    setSupported(Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition));
    return () => {
      mountedRef.current = false;
      clearDebounceTimer();
      clearStopFallbackTimer();
      pendingFinalRef.current = "";
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      listeningRef.current = false;
      if (recognition) detachRecognition(recognition);
    };
  }, [clearDebounceTimer, clearStopFallbackTimer]);

  /** Silently discard the current recognition session (no final callback). */
  const cancel = useCallback(() => {
    listeningRef.current = false;
    setListening(false);
    setInterim("");
    clearDebounceTimer();
    clearStopFallbackTimer();
    pendingFinalRef.current = "";
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) detachRecognition(recognition);
  }, [clearDebounceTimer, clearStopFallbackTimer]);

  /** Gracefully stop and deliver any speech the browser has already recognized. */
  const stop = useCallback(() => {
    listeningRef.current = false;
    setListening(false);
    const recognition = recognitionRef.current;
    if (!recognition) {
      flushPendingFinal();
      return;
    }

    // Deliver a final chunk that is only waiting on the debounce timer.
    flushPendingFinal();

    clearStopFallbackTimer();
    stopFallbackTimerRef.current = window.setTimeout(() => {
      stopFallbackTimerRef.current = null;
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setInterim("");
      detachRecognition(recognition);
    }, STOP_FALLBACK_MS);

    try {
      recognition.stop();
    } catch {
      clearStopFallbackTimer();
      recognitionRef.current = null;
      setInterim("");
      detachRecognition(recognition);
    }
  }, [clearStopFallbackTimer, flushPendingFinal]);

  const start = useCallback(() => {
    const speechWindow = window as SpeechWindow;
    const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Constructor) {
      setError("Voice input is not supported in this browser. Chrome or Edge works best — or type instead.");
      return;
    }

    cancel();
    setError(null);

    const recognition = new Constructor();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    const isCurrent = () => recognitionRef.current === recognition;

    recognition.onresult = (event) => {
      if (!mountedRef.current || !isCurrent()) return;

      let finalText = "";
      let interimText = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalText += text;
        } else {
          interimText += text;
        }
      }

      if (interimText.length > MAX_INTERIM_LENGTH) {
        interimText = `${interimText.slice(0, MAX_INTERIM_LENGTH)}…`;
      }
      setInterim(interimText);

      const chunk = finalText.trim();
      if (!chunk) return;

      pendingFinalRef.current = pendingFinalRef.current
        ? `${pendingFinalRef.current} ${chunk}`
        : chunk;

      clearDebounceTimer();
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        flushPendingFinal();
      }, FINAL_DEBOUNCE_MS);
    };

    recognition.onerror = (event) => {
      if (!mountedRef.current || !isCurrent()) return;
      if (event.error === "aborted") return;

      flushPendingFinal();
      setError(speechErrorMessage(event.error, isMobileSafari));
      listeningRef.current = false;
      setListening(false);
      setInterim("");
      clearStopFallbackTimer();
      recognitionRef.current = null;
      detachRecognition(recognition);
    };

    recognition.onend = () => {
      if (!mountedRef.current || !isCurrent()) return;
      recognitionRef.current = null;
      listeningRef.current = false;
      setListening(false);
      setInterim("");
      clearStopFallbackTimer();
      flushPendingFinal();
    };

    try {
      recognitionRef.current = recognition;
      listeningRef.current = true;
      setListening(true);
      recognition.start();
    } catch {
      if (isCurrent()) recognitionRef.current = null;
      listeningRef.current = false;
      setListening(false);
      setError("Voice input could not start. Please try again or type instead.");
      detachRecognition(recognition);
    }
  }, [cancel, clearDebounceTimer, clearStopFallbackTimer, flushPendingFinal, isMobileSafari]);

  const toggle = useCallback(() => {
    if (listeningRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  return useMemo(
    () => ({
      supported,
      listening,
      interim,
      error,
      setError,
      start,
      stop,
      cancel,
      toggle,
      isMobileSafari,
    }),
    [supported, listening, interim, error, start, stop, cancel, toggle, isMobileSafari],
  );
}

export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);

  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const generationRef = useRef(0);
  const speakTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    setSupported(true);
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const englishVoices = englishVoicesFrom(synth.getVoices());
      setVoices(englishVoices);

      try {
        const raw = window.localStorage.getItem(VOICE_KEY);
        if (!raw) {
          voiceRef.current = null;
          setSelectedVoice(null);
          return;
        }
        const parsed = JSON.parse(raw) as { name?: unknown; lang?: unknown } | null;
        if (!parsed || typeof parsed.name !== "string" || typeof parsed.lang !== "string") return;
        const matched = englishVoices.find(
          (voice) => voice.name === parsed.name && voice.lang === parsed.lang,
        );
        if (matched) {
          voiceRef.current = matched;
          setSelectedVoice(matched);
        }
      } catch {
        // Ignore storage/parse errors and fall back to the system voice.
      }
    };

    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);

    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
      generationRef.current += 1;
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }
      synth.cancel();
    };
  }, []);

  const setVoice = useCallback((voice: SpeechSynthesisVoice | null) => {
    voiceRef.current = voice;
    setSelectedVoice(voice);
    try {
      if (voice) {
        window.localStorage.setItem(
          VOICE_KEY,
          JSON.stringify({ name: voice.name, lang: voice.lang }),
        );
      } else {
        window.localStorage.removeItem(VOICE_KEY);
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const stop = useCallback(() => {
    generationRef.current += 1;
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setSpeakingText(null);
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const synth = window.speechSynthesis;
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }

    const wasActive = synth.speaking || synth.pending;
    synth.cancel();
    setSpeaking(false);
    setSpeakingText(null);

    const utterance = new SpeechSynthesisUtterance(trimmed);
    const voice = voiceRef.current;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "en-IN";
    }
    utterance.rate = 0.92;

    const markSpeaking = () => {
      if (generationRef.current !== generation) return;
      setSpeaking(true);
      setSpeakingText(trimmed);
    };
    const markStopped = () => {
      if (generationRef.current !== generation) return;
      setSpeaking(false);
      setSpeakingText(null);
    };
    utterance.onstart = markSpeaking;
    utterance.onend = markStopped;
    utterance.onerror = markStopped;

    const begin = () => {
      speakTimerRef.current = null;
      if (generationRef.current !== generation) return;
      markSpeaking();
      try {
        synth.speak(utterance);
      } catch {
        markStopped();
      }
    };

    if (wasActive) {
      // Chrome and Safari can drop an utterance queued immediately after cancel().
      speakTimerRef.current = window.setTimeout(begin, 60);
    } else {
      begin();
    }
  }, []);

  return useMemo(
    () => ({ supported, speaking, speakingText, speak, stop, voices, selectedVoice, setVoice }),
    [supported, speaking, speakingText, speak, stop, voices, selectedVoice, setVoice],
  );
}
