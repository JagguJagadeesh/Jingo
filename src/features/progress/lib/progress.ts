import { categoryLabels } from "@/shared/lib/ai/presets";
import {
  getAllCorrections,
  getAllMessages,
  getAllSessions,
  getAllVocabulary,
  getLatestRating,
  getRecentVocabulary,
  getUserMessageCount,
} from "@/shared/lib/db";
import { MAX_SESSION_SECONDS, wordsIn } from "@/shared/lib/format";
import type {
  ActivityDay,
  Correction,
  ErrorCategory,
  ErrorPattern,
  Message,
  ProgressData,
  Session,
  SessionListItem,
  SessionRating,
} from "@/shared/lib/types";

const weekdayFormatter = new Intl.DateTimeFormat("en-IN", { weekday: "short" });

interface DayBucket {
  seconds: number;
  sessions: number;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12, 0, 0, 0);
}

function daysBetween(a: string, b: string): number {
  return Math.round((dateFromKey(a).getTime() - dateFromKey(b).getTime()) / 86_400_000);
}

function sessionSeconds(session: Session, now: number): number {
  if (session.durationSeconds != null) return Math.max(0, session.durationSeconds);
  const started = new Date(session.startedAt).getTime();
  if (Number.isNaN(started)) return 0;
  // Same cap as the end route, so an unfinished session counts identically
  // before and after it is ended.
  return Math.max(0, Math.min(MAX_SESSION_SECONDS, (now - started) / 1000));
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

function ratingAverage(rating: SessionRating): number {
  return (rating.grammar + rating.vocabulary + rating.fluency + rating.task) / 4;
}

export function getProgressData(): ProgressData {
  const now = Date.now();
  const today = localDateKey(new Date(now));
  const sessions = getAllSessions();
  const messages = getAllMessages();
  const vocabulary = getAllVocabulary();

  const messagesBySession = new Map<string, Message[]>();
  for (const message of messages) {
    const list = messagesBySession.get(message.sessionId) ?? [];
    list.push(message);
    messagesBySession.set(message.sessionId, list);
  }

  const practiceSessions = sessions.filter((session) =>
    (messagesBySession.get(session.id) ?? []).some((message) => message.role === "user")
  );

  let totalTurns = 0;
  let totalWords = 0;
  let totalCorrections = 0;
  let totalSeconds = 0;

  const days = new Set<string>();
  const dayBuckets = new Map<string, DayBucket>();
  const categoryCounts = new Map<ErrorCategory, number>();
  const latestByCategory = new Map<ErrorCategory, Correction>();

  for (const session of practiceSessions) {
    const sessionMessages = messagesBySession.get(session.id) ?? [];
    const seconds = sessionSeconds(session, now);
    totalSeconds += seconds;
    const dayKey = localDateKey(new Date(session.startedAt));
    days.add(dayKey);
    const bucket = dayBuckets.get(dayKey) ?? { seconds: 0, sessions: 0 };
    bucket.seconds += seconds;
    bucket.sessions += 1;
    dayBuckets.set(dayKey, bucket);

    for (const message of sessionMessages) {
      if (message.role === "user") {
        totalTurns += 1;
        totalWords += wordsIn(message.content);
      } else if (message.correction) {
        totalCorrections += 1;
        const category = message.correction.category;
        categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
        latestByCategory.set(category, message.correction);
      }
    }
  }

  const activity: ActivityDay[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const day = addDays(new Date(now), -offset);
    const key = localDateKey(day);
    const bucket = dayBuckets.get(key);
    const daySeconds = bucket?.seconds ?? 0;
    const minutes = daySeconds > 0 ? Math.ceil(daySeconds / 60) : 0;
    activity.push({
      date: key,
      label: weekdayFormatter.format(day),
      minutes,
      sessions: bucket?.sessions ?? 0,
    });
  }

  const sortedDays = [...days].sort();
  let longest = 0;
  let run = 0;
  for (let index = 0; index < sortedDays.length; index += 1) {
    if (index === 0 || daysBetween(sortedDays[index], sortedDays[index - 1]) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
  }

  let current = 0;
  if (days.size > 0) {
    const latestDay = sortedDays[sortedDays.length - 1];
    if (latestDay === today || daysBetween(today, latestDay) === 1) {
      current = 1;
      for (let index = sortedDays.length - 1; index > 0; index -= 1) {
        if (daysBetween(sortedDays[index], sortedDays[index - 1]) === 1) {
          current += 1;
        } else {
          break;
        }
      }
    }
  }

  const ratedSessions = practiceSessions
    .filter((session): session is Session & { rating: SessionRating } => session.rating != null)
    .slice(-10);

  let skills: ProgressData["skills"] = null;
  if (ratedSessions.length > 0) {
    const ratings = ratedSessions.map((session) => session.rating);
    const grammar = average(ratings.map((rating) => rating.grammar));
    const vocab = average(ratings.map((rating) => rating.vocabulary));
    const fluency = average(ratings.map((rating) => rating.fluency));
    const task = average(ratings.map((rating) => rating.task));
    skills = {
      grammar,
      vocabulary: vocab,
      fluency,
      task,
      overall: average(ratings.map(ratingAverage)),
      estimatedLevel: ratings[ratings.length - 1].estimatedLevel,
      ratedSessions: ratedSessions.length,
    };
  }

  const errors: ErrorPattern[] = [...categoryCounts.entries()]
    .map(([category, count]) => ({
      category,
      count,
      latest: latestByCategory.get(category) ?? null,
    }))
    .sort(
      (a, b) =>
        b.count - a.count || categoryLabels[a.category].localeCompare(categoryLabels[b.category])
    );

  const recentSessions: SessionListItem[] = [...practiceSessions]
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
    .slice(0, 10)
    .map((session) => {
      const sessionMessages = messagesBySession.get(session.id) ?? [];
      const turnCount = sessionMessages.filter((message) => message.role === "user").length;
      const correctionCount = sessionMessages.filter(
        (message) => message.role === "assistant" && message.correction
      ).length;
      return {
        id: session.id,
        mode: session.mode,
        level: session.level,
        topic: session.topic,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        durationSeconds: session.durationSeconds,
        summary: session.summary,
        rating: session.rating,
        messageCount: sessionMessages.length,
        turnCount,
        correctionCount,
      };
    });

  return {
    totals: {
      sessions: practiceSessions.length,
      completedSessions: practiceSessions.filter((session) => session.endedAt != null).length,
      minutes: totalSeconds > 0 ? Math.ceil(totalSeconds / 60) : 0,
      turns: totalTurns,
      words: totalWords,
      corrections: totalCorrections,
      correctionsPer100:
        totalWords > 0 ? Math.round((totalCorrections / totalWords) * 100 * 10) / 10 : 0,
      vocabulary: vocabulary.length,
      practiceDays: days.size,
    },
    streak: { current, longest },
    activity,
    skills,
    errors,
    vocabulary: vocabulary.slice(0, 100),
    recentSessions,
  };
}

export function getFocusContext(): string | undefined {
  // Deliberately does NOT call getProgressData(): this runs on every adaptive
  // chat turn, so it uses small targeted queries instead of loading every
  // session, message, and vocabulary row.
  if (getUserMessageCount() === 0) return undefined;

  const parts: string[] = [];

  const rating = getLatestRating();
  if (rating) {
    parts.push(`Current estimated level: ${rating.estimatedLevel}.`);
  }

  const categoryTotals = new Map<ErrorCategory, number>();
  const latestByCategory = new Map<ErrorCategory, Correction>();
  for (const correction of getAllCorrections()) {
    categoryTotals.set(correction.category, (categoryTotals.get(correction.category) ?? 0) + 1);
    latestByCategory.set(correction.category, correction);
  }

  const topErrors = [...categoryTotals.entries()]
    .map(([category, count]) => ({
      category,
      count,
      latest: latestByCategory.get(category) ?? null,
    }))
    .sort(
      (a, b) =>
        b.count - a.count || categoryLabels[a.category].localeCompare(categoryLabels[b.category])
    )
    .slice(0, 3);

  if (topErrors.length > 0) {
    const top = topErrors
      .map((error) => {
        const example = error.latest
          ? ` — e.g. "${error.latest.original}" -> "${error.latest.corrected}"`
          : "";
        return `${categoryLabels[error.category]} (${error.count})${example}`;
      })
      .join("; ");
    parts.push(`Recent correction categories to revisit: ${top}.`);
  }

  const focusWords = getRecentVocabulary(5);
  if (focusWords.length > 0) {
    parts.push(`Words to recycle naturally: ${focusWords.map((word) => word.term).join(", ")}.`);
  }

  return parts.length ? parts.join(" ") : undefined;
}

export { daysBetween, localDateKey };
