import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import type {
  Correction,
  Level,
  Message,
  Mode,
  NewWord,
  Session,
  SessionRating,
  SessionSummary,
  VocabularyItem,
} from "@/shared/lib/types";

const DB_PATH =
  process.env.JINGO_DB_PATH ||
  process.env.MAATALU_DB_PATH ||
  path.join(process.cwd(), "data", "jingo.db");
const LEGACY_DEFAULT_DB_PATH = path.join(process.cwd(), "data", "maatalu.db");
const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "jingo.db");

type DbGlobal = typeof globalThis & { __jingoDb?: DatabaseSync };

function migrateLegacyDatabase(): void {
  if (process.env.JINGO_DB_PATH || process.env.MAATALU_DB_PATH) return;
  if (DB_PATH !== DEFAULT_DB_PATH) return;
  if (fs.existsSync(DEFAULT_DB_PATH) || !fs.existsSync(LEGACY_DEFAULT_DB_PATH)) return;
  fs.mkdirSync(path.dirname(DEFAULT_DB_PATH), { recursive: true });
  for (const suffix of ["", "-wal", "-shm"]) {
    const legacy = `${LEGACY_DEFAULT_DB_PATH}${suffix}`;
    if (!fs.existsSync(legacy)) continue;
    try {
      fs.renameSync(legacy, `${DEFAULT_DB_PATH}${suffix}`);
    } catch {
      // Leave the legacy file in place if it cannot be moved.
    }
  }
}

function openDatabase(): DatabaseSync {
  migrateLegacyDatabase();
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const database = new DatabaseSync(DB_PATH);
  database.exec("PRAGMA journal_mode = WAL;");
  database.exec("PRAGMA synchronous = NORMAL;");
  database.exec("PRAGMA busy_timeout = 5000;");
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL,
      level TEXT NOT NULL,
      topic TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration_seconds INTEGER,
      summary_json TEXT,
      rating_json TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      correction_json TEXT,
      new_words_json TEXT,
      hint_telugu TEXT,
      suggested_replies_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at);
    CREATE INDEX IF NOT EXISTS idx_vocabulary_last_seen ON vocabulary(last_seen_at);

    CREATE TABLE IF NOT EXISTS vocabulary (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL COLLATE NOCASE UNIQUE,
      meaning_telugu TEXT NOT NULL,
      example TEXT NOT NULL DEFAULT '',
      source_session_id TEXT,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      times_seen INTEGER NOT NULL DEFAULT 1
    );
  `);
  return database;
}

const db: DatabaseSync = (globalThis as DbGlobal).__jingoDb ?? openDatabase();
(globalThis as DbGlobal).__jingoDb = db;

// Prepared statements are cached per SQL string: node:sqlite re-parses the
// SQL on every `prepare()`, and these queries run on every chat turn.
const statements = new Map<string, ReturnType<DatabaseSync["prepare"]>>();
function stmt(sql: string): ReturnType<DatabaseSync["prepare"]> {
  let cached = statements.get(sql);
  if (!cached) {
    cached = db.prepare(sql);
    statements.set(sql, cached);
  }
  return cached;
}

function parseJson<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

type SessionRow = {
  id: string;
  mode: string;
  level: string;
  topic: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  summary_json: string | null;
  rating_json: string | null;
};

type MessageRow = {
  id: string;
  session_id: string;
  role: string;
  content: string;
  correction_json: string | null;
  new_words_json: string | null;
  hint_telugu: string | null;
  suggested_replies_json: string | null;
  created_at: string;
};

type VocabularyRow = {
  id: string;
  term: string;
  meaning_telugu: string;
  example: string;
  source_session_id: string | null;
  created_at: string;
  last_seen_at: string;
  times_seen: number;
};

function mapSession(row: SessionRow): Session {
  return {
    id: row.id,
    mode: row.mode as Mode,
    level: row.level as Level,
    topic: row.topic,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationSeconds: row.duration_seconds,
    summary: parseJson<SessionSummary>(row.summary_json),
    rating: parseJson<SessionRating>(row.rating_json),
  };
}

function mapMessage(row: MessageRow): Message {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role === "assistant" ? "assistant" : "user",
    content: row.content,
    correction: parseJson<Correction>(row.correction_json),
    newWords: parseJson<NewWord[]>(row.new_words_json) ?? [],
    hintTelugu: row.hint_telugu,
    suggestedReplies: parseJson<string[]>(row.suggested_replies_json) ?? [],
    createdAt: row.created_at,
  };
}

function mapVocabulary(row: VocabularyRow): VocabularyItem {
  return {
    id: row.id,
    term: row.term,
    meaningTelugu: row.meaning_telugu,
    example: row.example,
    sourceSessionId: row.source_session_id,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    timesSeen: row.times_seen,
  };
}

export function createSession(input: { mode: Mode; level: Level; topic: string }): Session {
  const id = randomUUID();
  const startedAt = new Date().toISOString();
  stmt("INSERT INTO sessions (id, mode, level, topic, started_at) VALUES (?, ?, ?, ?, ?)").run(
    id,
    input.mode,
    input.level,
    input.topic,
    startedAt
  );
  return getSession(id) as Session;
}

export function getSession(id: string): Session | null {
  const row = stmt("SELECT * FROM sessions WHERE id = ?").get(id) as SessionRow | undefined;
  return row ? mapSession(row) : null;
}

export function getMessages(sessionId: string): Message[] {
  const rows = stmt(
    "SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC, rowid ASC"
  ).all(sessionId) as unknown as MessageRow[];
  return rows.map(mapMessage);
}

/** Last `limit` messages of a session, oldest first. */
export function getRecentMessages(sessionId: string, limit: number): Message[] {
  const rows = stmt(
    "SELECT * FROM messages WHERE session_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?"
  ).all(sessionId, limit) as unknown as MessageRow[];
  return rows.reverse().map(mapMessage);
}

export function addMessage(input: {
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  correction?: Correction | null;
  newWords?: NewWord[];
  hintTelugu?: string | null;
  suggestedReplies?: string[];
}): Message {
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const newWords = input.newWords?.length ? input.newWords : null;
  stmt(
    `INSERT INTO messages
      (id, session_id, role, content, correction_json, new_words_json, hint_telugu, suggested_replies_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.sessionId,
    input.role,
    input.content,
    input.correction ? JSON.stringify(input.correction) : null,
    newWords ? JSON.stringify(newWords) : null,
    input.hintTelugu ?? null,
    input.suggestedReplies?.length ? JSON.stringify(input.suggestedReplies) : null,
    createdAt
  );

  if (newWords) {
    saveNewWords(input.sessionId, newWords, createdAt);
  }

  return {
    id,
    sessionId: input.sessionId,
    role: input.role,
    content: input.content,
    correction: input.correction ?? null,
    newWords: newWords ?? [],
    hintTelugu: input.hintTelugu ?? null,
    suggestedReplies: input.suggestedReplies ?? [],
    createdAt,
  };
}

function saveNewWords(sessionId: string, words: NewWord[], now: string): void {
  const statement = stmt(
    `INSERT INTO vocabulary
      (id, term, meaning_telugu, example, source_session_id, created_at, last_seen_at, times_seen)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)
     ON CONFLICT(term) DO UPDATE SET
       meaning_telugu = excluded.meaning_telugu,
       example = CASE WHEN excluded.example <> '' THEN excluded.example ELSE vocabulary.example END,
       last_seen_at = excluded.last_seen_at,
       times_seen = vocabulary.times_seen + 1`
  );

  const unique = new Map<string, NewWord>();
  for (const word of words) {
    const term = word.term.trim();
    const meaningTelugu = word.meaningTelugu.trim();
    if (!term || !meaningTelugu) continue;
    unique.set(term.toLowerCase(), {
      term,
      meaningTelugu,
      example: word.example.trim(),
    });
  }

  for (const word of unique.values()) {
    statement.run(randomUUID(), word.term, word.meaningTelugu, word.example, sessionId, now, now);
  }
}

export interface TurnMessageInput {
  content: string;
  correction: Correction | null;
  newWords: NewWord[];
  hintTelugu: string | null;
  suggestedReplies: string[];
}

/**
 * Stores the learner message and the coach reply atomically, but only if the
 * session is still open. Returns null when the session disappeared or ended
 * while the AI call was in flight.
 */
export function addTurnMessages(
  sessionId: string,
  userContent: string,
  assistant: TurnMessageInput
): { userMessage: Message; assistantMessage: Message } | null {
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = stmt("SELECT ended_at FROM sessions WHERE id = ?").get(sessionId) as
      | { ended_at: string | null }
      | undefined;
    if (!row || row.ended_at) {
      db.exec("ROLLBACK");
      return null;
    }

    const userMessage = addMessage({
      sessionId,
      role: "user",
      content: userContent,
    });
    const assistantMessage = addMessage({
      sessionId,
      role: "assistant",
      content: assistant.content,
      correction: assistant.correction,
      newWords: assistant.newWords,
      hintTelugu: assistant.hintTelugu,
      suggestedReplies: assistant.suggestedReplies,
    });
    db.exec("COMMIT");
    return { userMessage, assistantMessage };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback errors; the original failure is more useful.
    }
    throw error;
  }
}

export function endSession(
  id: string,
  input: {
    durationSeconds: number;
    summary: SessionSummary | null;
    rating: SessionRating | null;
  }
): Session | null {
  const endedAt = new Date().toISOString();
  stmt(
    `UPDATE sessions
     SET ended_at = ?, duration_seconds = ?, summary_json = ?, rating_json = ?
     WHERE id = ? AND ended_at IS NULL`
  ).run(
    endedAt,
    input.durationSeconds,
    input.summary ? JSON.stringify(input.summary) : null,
    input.rating ? JSON.stringify(input.rating) : null,
    id
  );
  return getSession(id);
}

export function deleteSession(id: string): boolean {
  const result = stmt("DELETE FROM sessions WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export function getAllSessions(): Session[] {
  const rows = stmt(
    "SELECT * FROM sessions ORDER BY started_at ASC, rowid ASC"
  ).all() as unknown as SessionRow[];
  return rows.map(mapSession);
}

export function getAllMessages(): Message[] {
  const rows = stmt(
    "SELECT * FROM messages ORDER BY created_at ASC, rowid ASC"
  ).all() as unknown as MessageRow[];
  return rows.map(mapMessage);
}

export function getAllVocabulary(): VocabularyItem[] {
  const rows = stmt(
    "SELECT * FROM vocabulary ORDER BY last_seen_at DESC, rowid DESC"
  ).all() as unknown as VocabularyRow[];
  return rows.map(mapVocabulary);
}

// --- Focused queries for the Smart-practice focus context -----------------
// These avoid loading every row (and parsing every JSON blob) on each turn.

export function getUserMessageCount(): number {
  const row = stmt("SELECT COUNT(*) AS n FROM messages WHERE role = 'user'").get() as {
    n: number;
  };
  return row.n;
}

export function getLatestRating(): SessionRating | null {
  const row = stmt(
    "SELECT rating_json FROM sessions WHERE rating_json IS NOT NULL ORDER BY started_at DESC, rowid DESC LIMIT 1"
  ).get() as { rating_json: string | null } | undefined;
  return row?.rating_json ? parseJson<SessionRating>(row.rating_json) : null;
}

/** Every stored correction, oldest first, so the last one per category is the latest. */
export function getAllCorrections(): Correction[] {
  const rows = stmt(
    "SELECT correction_json FROM messages WHERE correction_json IS NOT NULL ORDER BY created_at ASC, rowid ASC"
  ).all() as unknown as Array<{ correction_json: string | null }>;
  return rows
    .map((row) => parseJson<Correction>(row.correction_json))
    .filter((correction): correction is Correction => correction != null);
}

export function getRecentVocabulary(limit: number): VocabularyItem[] {
  const rows = stmt("SELECT * FROM vocabulary ORDER BY last_seen_at DESC, rowid DESC LIMIT ?").all(
    limit
  ) as unknown as VocabularyRow[];
  return rows.map(mapVocabulary);
}
