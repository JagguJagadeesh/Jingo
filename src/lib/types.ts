export type ProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "openrouter"
  | "custom"
  | "ollama";

export interface AiConfig {
  provider: ProviderId;
  model: string;
  apiKey: string;
  baseUrl?: string;
}

export type Level = "beginner" | "intermediate" | "advanced";
export type Mode = "free" | "roleplay" | "guided" | "adaptive";

export type ErrorCategory =
  | "grammar"
  | "vocabulary"
  | "word_order"
  | "articles"
  | "prepositions"
  | "tense"
  | "spelling"
  | "politeness"
  | "other";

export interface Correction {
  original: string;
  corrected: string;
  explanationTelugu: string;
  category: ErrorCategory;
}

export interface NewWord {
  term: string;
  meaningTelugu: string;
  example: string;
}

export interface Message {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  correction: Correction | null;
  newWords: NewWord[];
  hintTelugu: string | null;
  suggestedReplies: string[];
  createdAt: string;
}

export type EstimatedLevel = "A1" | "A2" | "B1" | "B2" | "C1";

export interface SessionSummary {
  summary: string;
  strengths: string[];
  focusAreas: string[];
}

export interface SessionRating {
  grammar: number;
  vocabulary: number;
  fluency: number;
  task: number;
  estimatedLevel: EstimatedLevel;
  comment: string;
}

export interface Session {
  id: string;
  mode: Mode;
  level: Level;
  topic: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  summary: SessionSummary | null;
  rating: SessionRating | null;
}

export interface SessionDetail {
  session: Session;
  messages: Message[];
}

export interface VocabularyItem {
  id: string;
  term: string;
  meaningTelugu: string;
  example: string;
  sourceSessionId: string | null;
  createdAt: string;
  lastSeenAt: string;
  timesSeen: number;
}

export interface ErrorPattern {
  category: ErrorCategory;
  count: number;
  latest: Correction | null;
}

export interface ActivityDay {
  date: string;
  label: string;
  minutes: number;
  sessions: number;
}

export interface SessionListItem {
  id: string;
  mode: Mode;
  level: Level;
  topic: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  summary: SessionSummary | null;
  rating: SessionRating | null;
  messageCount: number;
  turnCount: number;
  correctionCount: number;
}

export interface ProgressData {
  totals: {
    sessions: number;
    completedSessions: number;
    minutes: number;
    turns: number;
    words: number;
    corrections: number;
    correctionsPer100: number;
    vocabulary: number;
    practiceDays: number;
  };
  streak: {
    current: number;
    longest: number;
  };
  activity: ActivityDay[];
  skills: {
    grammar: number;
    vocabulary: number;
    fluency: number;
    task: number;
    overall: number;
    estimatedLevel: EstimatedLevel;
    ratedSessions: number;
  } | null;
  errors: ErrorPattern[];
  vocabulary: VocabularyItem[];
  recentSessions: SessionListItem[];
}
