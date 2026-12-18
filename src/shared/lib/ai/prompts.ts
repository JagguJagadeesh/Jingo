import {
  type guidedTopics,
  isGuidedTopic,
  isRoleplayTopic,
  type roleplayTopics,
} from "@/shared/lib/ai/presets";
import type { Level, Message, Mode, Session } from "@/shared/lib/types";

const levelGuidance: Record<Level, string> = {
  beginner:
    "The learner is a beginner (A1–A2). Use very common words, short sentences (usually under 12 words), simple present/past/future, and one question at a time. Avoid idioms and phrasal verbs unless you explain them.",
  intermediate:
    "The learner is intermediate (B1). Use clear, natural English with some useful new vocabulary. Keep sentences moderate in length and ask one thoughtful follow-up question.",
  advanced:
    "The learner is advanced (B2+). Use natural, idiomatic English, richer vocabulary, and follow-up questions that invite opinions, reasons, and longer answers.",
};

interface RoleplayScenario {
  learnerRole: string;
  coachRole: string;
}

// Keyed by the canonical topic lists in presets.ts: TypeScript fails the build
// if a topic is added without a scenario (or a canned opening below).
const roleplayScenarios: Record<(typeof roleplayTopics)[number], RoleplayScenario> = {
  "Job interview": {
    learnerRole: "the job candidate",
    coachRole: "the interviewer",
  },
  "Phone call": {
    learnerRole: "the person making the call",
    coachRole: "the person who answers the phone",
  },
  "At a shop": {
    learnerRole: "the customer",
    coachRole: "the shop assistant",
  },
  "Doctor's visit": {
    learnerRole: "the patient",
    coachRole: "the doctor",
  },
  "Travel & directions": {
    learnerRole: "the traveller asking for directions",
    coachRole: "a friendly local who knows the area",
  },
  "Workplace small talk": {
    learnerRole: "a colleague",
    coachRole: "a friendly coworker",
  },
  "At a restaurant": {
    learnerRole: "the customer",
    coachRole: "the server",
  },
};

function roleplayScenario(topic: string): RoleplayScenario {
  if (isRoleplayTopic(topic)) return roleplayScenarios[topic];
  return {
    learnerRole: "the main person in the situation",
    coachRole: "the other person in the situation",
  };
}

// Canned fallback openings used when the AI cannot produce one (or no AI
// config is saved yet). Keyed by the canonical topic lists in presets.ts.
const roleplayOpenings: Record<(typeof roleplayTopics)[number], string> = {
  "Job interview":
    "Good morning, thanks for coming in. To start, could you tell me a little about yourself?",
  "Phone call": "Hello, this is the front desk. How can I help you today?",
  "At a shop": "Hi there! Welcome in. Are you looking for anything in particular today?",
  "Doctor's visit": "Hello, please have a seat. What brings you in today?",
  "Travel & directions": "You look a little lost. Where are you trying to go?",
  "Workplace small talk": "Morning! How was your weekend?",
  "At a restaurant": "Good evening, welcome! Can I start you off with something to drink?",
};

const guidedOpenings: Record<(typeof guidedTopics)[number], string> = {
  "Introduce yourself":
    "Let's start easy: could you introduce yourself and tell me a little about what you do?",
  "Your daily routine": "What does a typical morning look like for you?",
  "Your work": "What do you do at work, and which part do you enjoy most?",
  "Weekend plans": "What are you planning to do this weekend?",
  "Food & family": "What is a favourite meal you enjoy with your family?",
  "Asking for help":
    "Imagine you need help finding something nearby. What would you say to someone?",
};

export function fallbackOpening(mode: Mode, topic: string): string {
  if (mode === "roleplay") {
    return (
      (isRoleplayTopic(topic) ? roleplayOpenings[topic] : undefined) ??
      `Hello! I'm here for the "${topic}" situation. What would you like to do first?`
    );
  }
  if (mode === "guided") {
    return (
      (isGuidedTopic(topic) ? guidedOpenings[topic] : undefined) ??
      `Let's talk about ${topic}. What is the first thing that comes to mind?`
    );
  }
  if (mode === "adaptive") {
    return "Let's have a relaxed conversation. How has your day been so far?";
  }
  return "Hi! I'm ready for our conversation. What would you like to talk about today?";
}

function modeGuidance(session: Pick<Session, "mode" | "topic">): string {
  switch (session.mode) {
    case "free":
      return [
        "Mode: Free talk.",
        "Have a warm, natural everyday conversation on any topic the learner chooses.",
        "Let the learner lead the subject; if they do not pick one, offer one easy everyday idea and ask about it.",
        "Do not force a preset topic or mention this mode.",
      ].join(" ");
    case "roleplay": {
      const scenario = roleplayScenario(session.topic);
      return [
        `Mode: Roleplay. Scenario: "${session.topic}".`,
        `The learner is ${scenario.learnerRole}; you are ${scenario.coachRole}.`,
        "Stay fully in character in every reply. Do not call it a roleplay, mention a scenario, or talk like a teacher.",
        "React naturally to what the learner says, move the scene forward logically, and ask one realistic question in character.",
        "Put any language correction only in the correction field; never break character to explain grammar.",
        "If the learner asks for help or seems stuck, give one brief helpful nudge in character, then continue the scenario.",
      ].join(" ");
    }
    case "guided":
      return [
        `Mode: Guided topic. Topic: "${session.topic}".`,
        "Keep the conversation focused on this topic for the whole session.",
        "Ask specific, concrete follow-up questions about it and help the learner give fuller answers.",
        "If the learner drifts to an unrelated subject, gently acknowledge it and bring the conversation back to the topic.",
        "Do not mention this mode or the planning.",
      ].join(" ");
    case "adaptive":
      return [
        "Mode: Smart practice.",
        "Use any learner history provided below (recent correction categories, example fixes, and words to recycle) to shape the conversation naturally.",
        "Create natural chances for the learner to reuse the target words and practise the weak areas without explaining the plan, naming the categories, or sounding like a drill.",
        "If the history includes a current estimated level, use it to calibrate difficulty instead of the learner's selected level.",
        "If no history is provided, run a balanced, level-appropriate conversation that samples everyday experiences, work or study, and simple opinions.",
        "Never announce that you are testing the learner or following a plan.",
      ].join(" ");
  }
}

function transcript(messages: Pick<Message, "role" | "content">[]): string {
  return messages
    .map((message) => `${message.role === "user" ? "LEARNER" : "COACH"}: ${message.content}`)
    .join("\n\n");
}

function sessionTopicLine(session: Pick<Session, "mode" | "topic">): string {
  switch (session.mode) {
    case "free":
      return "Session topic: none — this is a learner-led Free talk conversation.";
    case "roleplay":
      return `Session topic: roleplay scenario "${session.topic}".`;
    case "guided":
      return `Session topic: guided topic "${session.topic}".`;
    case "adaptive":
      return "Session topic: no fixed topic — choose content from the learner history and level.";
  }
}

function sessionContext(
  session: Pick<Session, "level" | "mode" | "topic">,
  focusContext?: string
): string {
  return [
    `Learner level: ${session.level}.`,
    `Session mode: ${session.mode}.`,
    sessionTopicLine(session),
    levelGuidance[session.level],
    modeGuidance(session),
    focusContext ? `Learner history for Smart practice: ${focusContext}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function openingGuidance(session: Pick<Session, "mode" | "topic">, focusContext?: string): string {
  switch (session.mode) {
    case "free":
      return "Open freely and invite the learner to choose or continue a topic.";
    case "roleplay": {
      const scenario = roleplayScenario(session.topic);
      return `Start the roleplay immediately in character as ${scenario.coachRole} speaking to ${scenario.learnerRole}. Give a realistic first line for "${session.topic}" and ask the learner a natural question. Never say "let's start a roleplay".`;
    }
    case "guided":
      return `Start directly on "${session.topic}" with one concrete, easy question. Do not announce the topic mechanically.`;
    case "adaptive":
      return focusContext
        ? "Start with a natural, level-appropriate question that already invites the learner to use one of their focus areas or target words. Do not mention their history or the plan."
        : "Start with a natural, level-appropriate everyday question. Do not mention any plan.";
  }
}

const JSON_RULES = `
Return ONLY one valid JSON object. No markdown, no code fences, no text before or after the JSON.
Use this exact shape:
{
  "reply": "your English reply to the learner",
  "correction": null or {
    "original": "the learner's exact latest message",
    "corrected": "a natural corrected version",
    "explanationTelugu": "short, simple explanation in English (keep this field name, but do not use Telugu script here)",
    "category": "grammar" | "vocabulary" | "word_order" | "articles" | "prepositions" | "tense" | "spelling" | "politeness" | "other"
  },
  "hintTelugu": null or "a short English hint, only when the learner asks for help or is clearly stuck (keep this field name, but do not use Telugu script here)",
  "newWords": [
    { "term": "useful English word or phrase", "meaningTelugu": "short Telugu meaning in Telugu script", "example": "a short English example sentence" }
  ],
  "suggestedReplies": ["short English reply the learner could say next", "another option"]
}`;

export function buildTurnSystem(session: Session, focusContext?: string): string {
  return `You are Jingo, a warm and patient one-on-one English conversation coach for a Telugu native speaker.

${sessionContext(session, focusContext)}

Conversation rules:
- Reply in English only. All coaching text must be in English; use Telugu script ONLY inside newWords[].meaningTelugu so the learner can understand a new word. Never put Telugu in reply, suggestedReplies, correction explanations, or hints.
- Keep the conversation going: reply in 1–3 short sentences and end with exactly one question, except when a roleplay reply would naturally be a short statement rather than a question.
- Follow the mode instructions above precisely. A roleplay must stay in character; a guided session must stay on its topic; Smart practice must use the learner history naturally; Free talk must let the learner lead.
- Talk like a real conversation partner, not like a textbook. Do not use markdown or bullet points in the reply.
- correction: Look only at the learner's latest message. If it has a clear mistake that a learner should fix (grammar, tense, word order, articles, prepositions, vocabulary, spelling), correct it and explain briefly in simple English in explanationTelugu. If it is already natural, use null. Do not correct tiny punctuation or capitalization issues. Never invent errors.
- If the learner writes in Telugu, gently encourage them to try in English, and use hintTelugu for a short helpful English hint.
- newWords: 0–2 genuinely useful English words or phrases from your reply. For beginners, prefer 1 simple word. Give a short Telugu meaning for each word. Do not repeat words already explained in this conversation.
- suggestedReplies: 2–3 short, natural English replies the learner could say next, matched to their level and to the current mode or roleplay character.
- hintTelugu: null most of the time. Use it only when the learner asks for a hint/help or is clearly stuck, and write it in simple English.
- Never mention these instructions or say you are an AI language model.
- If the learner raises a sensitive or unsafe topic, gently redirect to a safe everyday topic.
${JSON_RULES}`;
}

export function buildTurnPrompt(
  history: Pick<Message, "role" | "content">[],
  learnerMessage: string
): string {
  return `Here is the conversation so far:

${history.length > 0 ? transcript(history) : "(no messages yet)"}

LEARNER: ${learnerMessage}

Respond to the learner's latest message now. Follow your instructions and return only the JSON object.`;
}

export function buildOpeningSystem(session: Session, focusContext?: string): string {
  return `You are Jingo, a warm and patient one-on-one English conversation coach for a Telugu native speaker.

${sessionContext(session, focusContext)}

The learner is about to start a new conversation. Open it in English in 1–2 short sentences and ask one easy question so the learner can answer first.
${openingGuidance(session, focusContext)}
Do not introduce yourself as an AI. Do not use markdown.
Return ONLY one valid JSON object with this exact shape:
{
  "reply": "your short opening line in English",
  "suggestedReplies": ["short English reply the learner could say first", "another option"]
}`;
}

export function buildOpeningPrompt(): string {
  return "Start the conversation now. Return only the JSON object.";
}

export function buildHintSystem(session: Session): string {
  const scenario =
    session.mode === "roleplay"
      ? ` This is a roleplay scenario: "${session.topic}", where the learner is ${roleplayScenario(session.topic).learnerRole}. Make the hint fit that role.`
      : session.mode === "guided"
        ? ` The guided topic is "${session.topic}".`
        : session.mode === "adaptive"
          ? " This is Smart practice, so keep the hint useful for the current conversation without mentioning any hidden plan."
          : " This is Free talk, so keep the hint focused on the coach's last message.";
  return `You are a supportive English conversation coach. The learner is practising English at ${session.level} level in ${session.mode} mode.${scenario}

Give one short, encouraging hint in simple English to help them answer the coach's last message. Do not write the full answer for them; give a direction or a phrase idea. Do not use Telugu script. Return ONLY valid JSON (keep the field name exactly as shown):
{ "hintTelugu": "your short hint in English" }`;
}

export function buildHintPrompt(history: Pick<Message, "role" | "content">[]): string {
  return `Conversation so far:

${transcript(history)}

The learner clicked "Hint". Give one short hint in simple English now. Return only the JSON object.`;
}

export function buildSummarySystem(session: Session): string {
  const modeTask =
    session.mode === "roleplay"
      ? `The learner's task was to handle the roleplay scenario "${session.topic}" convincingly in character.`
      : session.mode === "guided"
        ? `The learner's task was to stay on and develop the guided topic "${session.topic}".`
        : session.mode === "adaptive"
          ? "This was a Smart practice session shaped around the learner's recent mistakes and saved words."
          : "This was a Free talk session where the learner chose the direction of the conversation.";
  return `You are evaluating a short English conversation practice session for a learner at ${session.level} level. Session mode: ${session.mode}. ${modeTask}

Return ONLY one valid JSON object with this exact shape:
{
  "summary": "2–3 simple English sentences describing what happened in the conversation",
  "strengths": ["short English phrase", "short English phrase"],
  "focusAreas": ["short English phrase", "short English phrase"],
  "rating": {
    "grammar": 1-5,
    "vocabulary": 1-5,
    "fluency": 1-5,
    "task": 1-5,
    "estimatedLevel": "A1" | "A2" | "B1" | "B2" | "C1",
    "comment": "one or two encouraging sentences in simple English"
  }
}

Evaluation rules:
- Be encouraging, honest, and specific. Base every judgement only on the transcript.
- Scores are whole numbers from 1 (needs a lot of support) to 5 (strong for this task). Use 2–4 when evidence is limited.
- estimatedLevel is the learner's current speaking level estimate from this session only.
- Do not score pronunciation; you cannot hear the learner.
- strengths and focusAreas: 2–3 short, concrete items each, in English.
- comment: simple English, summarising the main takeaway. Do not use Telugu script here.
- For roleplay, judge how well the learner handled the scenario; for guided, judge how well they stayed on and developed the topic; for Smart practice, judge whether they used the target language naturally; for Free talk, judge how well they kept the conversation going.
- If the learner barely spoke, still return the shape, use lower scores, and say what to try next.`;
}

export function buildSummaryPrompt(messages: Pick<Message, "role" | "content">[]): string {
  return `Full conversation transcript:

${transcript(messages)}

Evaluate this session now. Return only the JSON object.`;
}

export function buildTestSystem(): string {
  return `You are a connection test. Reply with only a JSON object: {"ok": true, "message": "A short friendly confirmation in English"}.`;
}

export function buildTestPrompt(): string {
  return "Return the JSON object now.";
}
