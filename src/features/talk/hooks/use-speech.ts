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
  processLocally?: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
};

type OnDeviceRecognitionOptions = {
  langs: string[];
  processLocally?: boolean;
  quality?: string;
};

type RecognitionConstructor = (new () => RecognitionLike) & {
  available?: (options: OnDeviceRecognitionOptions) => Promise<string>;
  install?: (options: OnDeviceRecognitionOptions) => Promise<boolean>;
};

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

type OfflineVoiceStatus =
  "unknown" | "unsupported" | "downloadable" | "downloading" | "available" | "unavailable";

type VoiceErrorKind =
  | "permission"
  | "service-blocked"
  | "no-microphone"
  | "mic-busy"
  | "insecure"
  | "network"
  | "language"
  | "generic"
  | "info";

interface VoiceErrorDescription {
  message: string;
  kind: VoiceErrorKind;
}

const MAX_INTERIM_LENGTH = 500;
const FINAL_DEBOUNCE_MS = 150;
const STOP_FALLBACK_MS = 900;
const VOICE_KEY = "jingo.voice.v1";
const LEGACY_VOICE_KEY = "maatalu.voice.v1";
const RECOGNITION_LANG = "en-IN";
const MAX_NETWORK_RETRIES = 2;
const NETWORK_RETRY_DELAYS_MS = [350, 900];

function normalizeOfflineStatus(value: unknown): OfflineVoiceStatus {
  switch (value) {
    case "available":
    case "downloadable":
    case "downloading":
    case "unavailable":
      return value;
    default:
      return "unavailable";
  }
}

function describeSpeechError(
  code: string | undefined,
  options: { isMobileSafari: boolean; local: boolean }
): VoiceErrorDescription {
  const { isMobileSafari, local } = options;
  if (isMobileSafari && (code === "not-allowed" || code === "service-not-allowed")) {
    return {
      kind: "permission",
      message:
        "Voice needs microphone permission and a fresh tap on iOS. Tap the mic, allow Microphone if asked, then speak right away — or type your reply.",
    };
  }
  switch (code) {
    case "not-allowed":
      return {
        kind: "permission",
        message:
          "Microphone access is blocked for this site. Allow Microphone in your browser's site settings (the lock icon in the address bar), then tap the mic again — or type your reply.",
      };
    case "service-not-allowed":
      return local
        ? {
            kind: "service-blocked",
            message:
              "The offline voice is not ready yet. Try the mic again, download the offline voice, or type your reply.",
          }
        : {
            kind: "service-blocked",
            message:
              "This browser blocked its speech service. Try Chrome or Edge, allow Microphone in site settings, or type your reply.",
          };
    case "no-speech":
      return {
        kind: "generic",
        message: "I didn't hear anything. Tap the mic and speak right away — or type your reply.",
      };
    case "audio-capture":
      return {
        kind: "mic-busy",
        message:
          "Your microphone is busy or unavailable. Close other apps using it, then tap the mic again — or type your reply.",
      };
    case "network":
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return {
          kind: "network",
          message:
            "You're offline. Voice input needs an internet connection — type your reply for now.",
        };
      }
      return {
        kind: "network",
        message:
          "The browser's speech service could not be reached. Check your connection, VPN or firewall, try Chrome or Edge, or type instead.",
      };
    case "language-not-supported":
      return {
        kind: "language",
        message:
          "English speech recognition is not supported in this browser. Please type instead.",
      };
    default:
      return {
        kind: "generic",
        message: "Voice input stopped. Tap the mic to try again, or type your reply.",
      };
  }
}

function describeMicrophoneError(caught: unknown, isMobileSafari: boolean): VoiceErrorDescription {
  const name =
    caught && typeof caught === "object" && "name" in caught
      ? String((caught as { name?: unknown }).name ?? "")
      : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return {
        kind: "permission",
        message: isMobileSafari
          ? "Microphone access is off. Allow Microphone for this site in your browser settings, then tap the mic again — or type your reply."
          : "Microphone access is blocked. Allow Microphone in your browser's site settings (the lock icon in the address bar), then tap the mic again — or type your reply.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
      return {
        kind: "no-microphone",
        message:
          "No microphone was found. Connect or enable one in your system settings, then tap the mic again — or type your reply.",
      };
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return {
        kind: "mic-busy",
        message:
          "Your microphone is busy or unavailable. Close other apps using it, then tap the mic again — or type your reply.",
      };
    case "SecurityError":
      return {
        kind: "insecure",
        message:
          "Voice input needs a secure page. Open Jingo at http://localhost or an https:// address, or type instead.",
      };
    default:
      return {
        kind: "generic",
        message:
          "Could not access your microphone. Check your browser and system microphone settings, then try again — or type your reply.",
      };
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
  const [requesting, setRequesting] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<VoiceErrorKind | null>(null);
  const [offlineVoice, setOfflineVoiceState] = useState<OfflineVoiceStatus>("unknown");
  const [installingOfflineVoice, setInstallingOfflineVoice] = useState(false);
  const [isMobileSafari] = useState(() => detectMobileSafari());

  const recognitionRef = useRef<RecognitionLike | null>(null);
  const constructorRef = useRef<RecognitionConstructor | null>(null);
  const activeRef = useRef(false);
  const requestingRef = useRef(false);
  const intentTokenRef = useRef(0);
  const mountedRef = useRef(true);
  const onFinalRef = useRef(onFinal);
  const debounceTimerRef = useRef<number | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const pendingFinalRef = useRef("");
  const retryCountRef = useRef(0);
  const endRestartCountRef = useRef(0);
  const lastStartAtRef = useRef(0);
  const offlineVoiceRef = useRef<OfflineVoiceStatus>("unknown");
  const launchRef = useRef<(local: boolean) => void>(() => {});

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const setOfflineVoice = useCallback((status: OfflineVoiceStatus) => {
    offlineVoiceRef.current = status;
    setOfflineVoiceState(status);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setErrorKind(null);
  }, []);

  const fail = useCallback((description: VoiceErrorDescription) => {
    setError(description.message);
    setErrorKind(description.kind);
  }, []);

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

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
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
    const Ctor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    constructorRef.current = Ctor ?? null;
    setSupported(Boolean(Ctor));

    if (Ctor && typeof Ctor.available === "function") {
      try {
        Promise.resolve(Ctor.available({ langs: [RECOGNITION_LANG], processLocally: true }))
          .then((status) => {
            if (mountedRef.current) setOfflineVoice(normalizeOfflineStatus(status));
          })
          .catch(() => {
            if (mountedRef.current) setOfflineVoice("unavailable");
          });
      } catch {
        setOfflineVoice("unavailable");
      }
    } else {
      setOfflineVoice("unsupported");
    }

    return () => {
      mountedRef.current = false;
      activeRef.current = false;
      requestingRef.current = false;
      intentTokenRef.current += 1;
      clearDebounceTimer();
      clearStopFallbackTimer();
      clearRetryTimer();
      pendingFinalRef.current = "";
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) detachRecognition(recognition);
    };
  }, [clearDebounceTimer, clearRetryTimer, clearStopFallbackTimer, setOfflineVoice]);

  useEffect(() => {
    const handleOnline = () => {
      if (errorKind === "network") clearError();
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [clearError, errorKind]);

  /** Silently discard the current recognition session (no final callback). */
  const cancel = useCallback(() => {
    intentTokenRef.current += 1;
    activeRef.current = false;
    if (requestingRef.current) {
      requestingRef.current = false;
      setRequesting(false);
    }
    setListening(false);
    setInterim("");
    clearDebounceTimer();
    clearStopFallbackTimer();
    clearRetryTimer();
    pendingFinalRef.current = "";
    retryCountRef.current = 0;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) detachRecognition(recognition);
  }, [clearDebounceTimer, clearRetryTimer, clearStopFallbackTimer]);

  /** Gracefully stop and deliver any speech the browser has already recognized. */
  const stop = useCallback(() => {
    intentTokenRef.current += 1;
    activeRef.current = false;
    if (requestingRef.current) {
      requestingRef.current = false;
      setRequesting(false);
    }
    setListening(false);
    clearRetryTimer();
    retryCountRef.current = 0;
    const recognition = recognitionRef.current;
    if (!recognition) {
      flushPendingFinal();
      setInterim("");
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
  }, [clearRetryTimer, clearStopFallbackTimer, flushPendingFinal]);

  const launchRecognition = useCallback(
    (local: boolean) => {
      const Ctor = constructorRef.current;
      if (!Ctor || !mountedRef.current || !activeRef.current) return;

      const recognition = new Ctor();
      recognition.lang = RECOGNITION_LANG;
      recognition.continuous = true;
      recognition.interimResults = true;
      if (local && typeof recognition.processLocally === "boolean") {
        recognition.processLocally = true;
      }
      lastStartAtRef.current = Date.now();

      const isCurrent = () => mountedRef.current && recognitionRef.current === recognition;

      recognition.onresult = (event) => {
        if (!isCurrent()) return;
        retryCountRef.current = 0;
        endRestartCountRef.current = 0;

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
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        const code = event.error;
        if (code === "aborted") return;

        if (!activeRef.current) {
          // The user stopped while the browser was finishing; clean up quietly.
          flushPendingFinal();
          recognitionRef.current = null;
          setListening(false);
          setInterim("");
          clearStopFallbackTimer();
          detachRecognition(recognition);
          return;
        }

        if (code === "network" && retryCountRef.current < MAX_NETWORK_RETRIES) {
          flushPendingFinal();
          retryCountRef.current += 1;
          recognitionRef.current = null;
          detachRecognition(recognition);
          setInterim("");
          clearRetryTimer();
          const nextLocal = offlineVoiceRef.current === "available";
          const delay =
            NETWORK_RETRY_DELAYS_MS[
              Math.min(retryCountRef.current - 1, NETWORK_RETRY_DELAYS_MS.length - 1)
            ];
          retryTimerRef.current = window.setTimeout(() => {
            retryTimerRef.current = null;
            if (!mountedRef.current || !activeRef.current) return;
            launchRef.current(nextLocal);
          }, delay);
          return;
        }

        flushPendingFinal();
        recognitionRef.current = null;
        detachRecognition(recognition);
        activeRef.current = false;
        setListening(false);
        setInterim("");
        clearStopFallbackTimer();
        clearRetryTimer();
        retryCountRef.current = 0;
        fail(describeSpeechError(code, { isMobileSafari, local }));
      };

      recognition.onend = () => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setInterim("");
        clearStopFallbackTimer();
        flushPendingFinal();

        if (!activeRef.current) {
          setListening(false);
          retryCountRef.current = 0;
          return;
        }

        // Browsers can end a continuous session on their own (silence, service timeout).
        // Restart while the user still wants to listen, with a guard against tight loops.
        const rapid = Date.now() - lastStartAtRef.current < 1000;
        endRestartCountRef.current = rapid ? endRestartCountRef.current + 1 : 0;
        if (endRestartCountRef.current <= 3) {
          clearRetryTimer();
          const nextLocal = local || offlineVoiceRef.current === "available";
          retryTimerRef.current = window.setTimeout(() => {
            retryTimerRef.current = null;
            if (!mountedRef.current || !activeRef.current) return;
            launchRef.current(nextLocal);
          }, 150);
          return;
        }

        activeRef.current = false;
        setListening(false);
        retryCountRef.current = 0;
        fail({
          kind: "generic",
          message: "Voice input stopped. Tap the mic to try again, or type your reply.",
        });
      };

      try {
        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        if (recognitionRef.current === recognition) recognitionRef.current = null;
        detachRecognition(recognition);
        activeRef.current = false;
        setListening(false);
        clearRetryTimer();
        retryCountRef.current = 0;
        fail({
          kind: "generic",
          message: "Voice input could not start. Please try again or type instead.",
        });
      }
    },
    [
      clearDebounceTimer,
      clearRetryTimer,
      clearStopFallbackTimer,
      fail,
      flushPendingFinal,
      isMobileSafari,
    ]
  );

  useEffect(() => {
    launchRef.current = launchRecognition;
  }, [launchRecognition]);

  const start = useCallback(async () => {
    if (requestingRef.current || activeRef.current) return;
    const speechWindow = window as SpeechWindow;
    const Ctor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Ctor) {
      fail({
        kind: "generic",
        message:
          "Voice input is not supported in this browser. Chrome or Edge works best — or type instead.",
      });
      return;
    }
    if (typeof window !== "undefined" && window.isSecureContext === false) {
      fail({
        kind: "insecure",
        message:
          "Voice input needs a secure page. Open Jingo at http://localhost or an https:// address, or type instead.",
      });
      return;
    }

    const token = intentTokenRef.current + 1;
    intentTokenRef.current = token;
    clearError();
    clearDebounceTimer();
    clearStopFallbackTimer();
    clearRetryTimer();
    pendingFinalRef.current = "";
    retryCountRef.current = 0;
    endRestartCountRef.current = 0;
    setInterim("");

    const previous = recognitionRef.current;
    recognitionRef.current = null;
    if (previous) detachRecognition(previous);

    // Ask for microphone access first on Chromium/Safari desktop so permission and
    // device problems produce an accurate message instead of a vague speech error.
    // iOS Safari needs the click gesture to go straight to recognition.start().
    const canPreflight =
      !isMobileSafari &&
      typeof navigator !== "undefined" &&
      typeof navigator.mediaDevices?.getUserMedia === "function";

    if (canPreflight) {
      requestingRef.current = true;
      setRequesting(true);
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (caught) {
        if (!mountedRef.current || intentTokenRef.current !== token) return;
        requestingRef.current = false;
        setRequesting(false);
        fail(describeMicrophoneError(caught, isMobileSafari));
        return;
      }
      stream?.getTracks().forEach((track) => void track.stop());
      if (!mountedRef.current || intentTokenRef.current !== token) return;
      requestingRef.current = false;
      setRequesting(false);
    }

    activeRef.current = true;
    setListening(true);
    launchRef.current(offlineVoiceRef.current === "available");
  }, [
    clearDebounceTimer,
    clearError,
    clearRetryTimer,
    clearStopFallbackTimer,
    fail,
    isMobileSafari,
  ]);

  const installOfflineVoice = useCallback(async () => {
    const Ctor = constructorRef.current;
    if (!Ctor || typeof Ctor.install !== "function" || installingOfflineVoice) return;
    setInstallingOfflineVoice(true);
    try {
      const installed = await Ctor.install({
        langs: [RECOGNITION_LANG],
        processLocally: true,
      });
      if (!mountedRef.current) return;
      if (installed) {
        setOfflineVoice("available");
        setError("Offline voice is ready. Tap the mic to start speaking.");
        setErrorKind("info");
      } else {
        fail({
          kind: "network",
          message:
            "The offline voice pack could not be downloaded. Check your connection and try again, or type your reply.",
        });
      }
    } catch {
      if (!mountedRef.current) return;
      fail({
        kind: "network",
        message:
          "Could not start the offline voice download. Tap the button again, or type your reply.",
      });
    } finally {
      if (mountedRef.current) setInstallingOfflineVoice(false);
    }
  }, [fail, installingOfflineVoice, setOfflineVoice]);

  const toggle = useCallback(() => {
    if (requestingRef.current) return;
    if (activeRef.current) {
      stop();
    } else {
      void start();
    }
  }, [start, stop]);

  return useMemo(
    () => ({
      supported,
      listening,
      requesting,
      interim,
      error,
      errorKind,
      clearError,
      start,
      stop,
      cancel,
      toggle,
      isMobileSafari,
      offlineVoice,
      installingOfflineVoice,
      installOfflineVoice,
    }),
    [
      supported,
      listening,
      requesting,
      interim,
      error,
      errorKind,
      clearError,
      start,
      stop,
      cancel,
      toggle,
      isMobileSafari,
      offlineVoice,
      installingOfflineVoice,
      installOfflineVoice,
    ]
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
        const raw =
          window.localStorage.getItem(VOICE_KEY) ?? window.localStorage.getItem(LEGACY_VOICE_KEY);
        if (!raw) {
          voiceRef.current = null;
          setSelectedVoice(null);
          return;
        }
        if (!window.localStorage.getItem(VOICE_KEY)) {
          try {
            window.localStorage.setItem(VOICE_KEY, raw);
            window.localStorage.removeItem(LEGACY_VOICE_KEY);
          } catch {
            // Ignore migration errors; the legacy value still works.
          }
        }
        const parsed = JSON.parse(raw) as { name?: unknown; lang?: unknown } | null;
        if (!parsed || typeof parsed.name !== "string" || typeof parsed.lang !== "string") return;
        const matched = englishVoices.find(
          (voice) => voice.name === parsed.name && voice.lang === parsed.lang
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
          JSON.stringify({ name: voice.name, lang: voice.lang })
        );
        window.localStorage.removeItem(LEGACY_VOICE_KEY);
      } else {
        window.localStorage.removeItem(VOICE_KEY);
        window.localStorage.removeItem(LEGACY_VOICE_KEY);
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
    [supported, speaking, speakingText, speak, stop, voices, selectedVoice, setVoice]
  );
}
