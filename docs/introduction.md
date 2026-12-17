---

title: "Introduction"
description: "What is Jingo and why it exists"
---

# Introduction

**Jingo** is a personal, single-user, local-first web app that helps a Telugu native speaker practise English through one-on-one AI conversation (text and browser voice) and track progress. The user brings their own AI provider key (BYOK). There are no accounts, no cloud sync, no social features, and no gamification beyond streaks and progress stats.

## Why Jingo?

Most language apps focus on flashcards, multiple choice, or gamified exercises. Jingo focuses on **speaking** — real conversations with an AI coach that:

- **Listens** to what you say (text or voice)
- **Corrects** gently with explanations and error categories
- **Teaches** new words with Telugu meanings right in the chat
- **Adapts** to your level, mistakes, and vocabulary
- **Tracks** your progress with real metrics

## Core Philosophy

| Principle                                  | What it means                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| **Personal & Local**                       | Single-user, no login, no cloud, no telemetry                                |
| **BYOK (Bring Your Own Key)**              | Your API key stays in browser localStorage and is never stored by the server |
| **Deterministic Progress**                 | Stats calculated from your data, never invented by AI                        |
| **No Fake Scores**                         | If AI review fails, you get a plain recap — no made-up ratings               |
| **English Interface, Telugu for Learning** | UI in English; Telugu only for new word meanings in chat                     |

## What You Get

<FeatureGrid>
  <IconFeature 
    icon={<MessageSquare className="h-6 w-6" />}
    title="Four Practice Modes"
    description="Free talk, Roleplay (7 scenarios), Guided topics (6 topics), Smart practice (adaptive)"
  />
  <IconFeature 
    icon={<Brain className="h-6 w-6" />}
    title="Three Proficiency Levels"
    description="Beginner (A1–A2), Intermediate (B1), Advanced (B2+)"
  />
  <IconFeature 
    icon={<Zap className="h-6 w-6" />}
    title="Six AI Providers"
    description="OpenAI, Anthropic, Gemini, OpenRouter, Custom, Ollama (local)"
  />
  <IconFeature 
    icon={<Mic className="h-6 w-6" />}
    title="Voice Input & Output"
    description="Browser speech recognition + synthesis with offline voice support"
  />
  <IconFeature 
    icon={<Shield className="h-6 w-6" />}
    title="100% Private"
    description="API key in localStorage, SQLite database local, no tracking"
  />
  <IconFeature 
    icon={<Terminal className="h-6 w-6" />}
    title="Progress Dashboard"
    description="Streaks, skill bars, 14-day chart, mistakes, word bank, export"
  />
</FeatureGrid>

## Quick Links

<NextSteps>
  <NextStep href="/docs/quickstart" title="Quick Start" description="Get running in 5 minutes" />
  <NextStep href="/docs/configuration" title="Configuration" description="Environment variables, database, AI settings" />
  <NextStep href="/docs/architecture" title="Architecture" description="Request flows, AI layer, database, progress calculations" />
  <NextStep href="/docs/api-reference" title="API Reference" description="Complete endpoint documentation" />
</NextSteps>
