"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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
  // Check for iOS Safari (not Chrome on iOS which uses WebKit)
  return /iPad|iPhone|iPod/.test(ua) && !("MSStream" in window);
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

  const MAX_INTERIM_LENGTH = 500;
  const DEBOUNCE_MS = 150;

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    mountedRef.current = true;
    const speechWindow = window as SpeechWindow;
    const hasSupport = Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
    setSupported(hasSupport);
    return () => {
      mountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    listeningRef.current = false;
    setListening(false);
    setInterim("");
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      try {
        recognition.stop();
      } catch {
        // It may already have stopped.
      }
    }
  }, []);

  const start = useCallback(() => {
    const speechWindow = window as SpeechWindow;
    const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Constructor) {
      setError("Voice input is not supported in this browser. Chrome or Edge works best — or type instead.");
      return;
    }

    // Clean up any existing recognition first
    stop();

    setError(null);
    const recognition = new Constructor();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      if (!mountedRef.current) return;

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

      // Truncate interim text at MAX_INTERIM_LENGTH
      if (interimText.length > MAX_INTERIM_LENGTH) {
        interimText = interimText.slice(0, MAX_INTERIM_LENGTH) + "…";
      }
      setInterim(interimText);

      if (finalText.trim()) {
        // Debounce the final callback
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current) {
            onFinalRef.current(finalText.trim());
            setInterim("");
          }
          debounceTimerRef.current = null;
        }, DEBOUNCE_MS);
      }
    };

    recognition.onerror = (event) => {
      if (!mountedRef.current) return;
      if (event.error === "aborted") return;
      setError(speechErrorMessage(event.error, isMobileSafari));
      listeningRef.current = false;
      setListening(false);
      setInterim("");
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };

    recognition.onend = () => {
      if (!mountedRef.current) return;
      // Never auto-restart; user must explicitly call start()
      listeningRef.current = false;
      setListening(false);
      setInterim("");
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };

    try {
      listeningRef.current = true;
      setListening(true);
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      listeningRef.current = false;
      setListening(false);
      setError("Voice input could not start. Please try again or type instead.");
    }
  }, [isMobileSafari, stop]);

  const toggle = useCallback(() => {
    if (listeningRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  return { supported, listening, interim, error, setError, start, stop, toggle, isMobileSafari };
}

export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const VOICE_KEY = "maatalu.voice.v1";

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    setSupported(true);

    const loadVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      const englishVoices = allVoices.filter((voice) => /^en[-_]/i.test(voice.lang));
      setVoices(englishVoices);

      // Try to restore saved voice preference
      try {
        const saved = window.localStorage.getItem(VOICE_KEY);
        if (saved) {
          const { name, lang } = JSON.parse(saved);
          const matched = englishVoices.find((v) => v.name === name && v.lang === lang);
          if (matched) {
            setSelectedVoice(matched);
            voiceRef.current = matched;
          }
        }
      } catch {
        // Ignore parse errors
      }

      // Fallback: auto-select first English voice
      if (!voiceRef.current && englishVoices.length > 0) {
        voiceRef.current = englishVoices.find((voice) => /^en-IN/i.test(voice.lang)) || englishVoices[0];
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const setVoice = useCallback((voice: SpeechSynthesisVoice) => {
    setSelectedVoice(voice);
    voiceRef.current = voice;
    try {
      window.localStorage.setItem(VOICE_KEY, JSON.stringify({ name: voice.name, lang: voice.lang }));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      // Double-cancel to handle browser bug where queue isn't fully cleared
      window.setTimeout(() => {
        window.speechSynthesis.cancel();
      }, 50);
    }
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    // Clear any pending speech first
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(trimmed);
    if (voiceRef.current) {
      utterance.voice = voiceRef.current;
      utterance.lang = voiceRef.current.lang;
    } else {
      utterance.lang = "en-IN";
    }
    utterance.rate = 0.92;

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  return { supported, speaking, speak, stop, voices, selectedVoice, setVoice };
}