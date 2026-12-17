import { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen, Zap, MessageSquare, Brain, Mic,
  Settings, ChevronRight, Check, Sparkles,
  Briefcase, Compass, Sparkles as SparklesIcon,
  ArrowRight, Shield, Database, Key, Globe
} from "lucide-react";
import { ArcReactor } from "@/components/hud";

export const metadata: Metadata = {
  title: "Documentation | Jingo",
  description: "Jingo — personal English speaking coach for Telugu speakers. AI conversation practice with progress tracking.",
};

type ModeColor = "arc" | "gold" | "signal";

const modes: Array<{ id: string; title: string; desc: string; icon: React.ElementType; color: ModeColor }> = [
  {
    id: "free",
    title: "Free talk",
    desc: "Open conversation, you lead the topic",
    icon: MessageSquare,
    color: "arc"
  },
  {
    id: "roleplay",
    title: "Roleplay",
    desc: "Interview, phone call, shop, doctor, travel, workplace, restaurant",
    icon: Briefcase,
    color: "gold"
  },
  {
    id: "guided",
    title: "Guided topic",
    desc: "Introduce yourself, daily routine, work, weekend, food & family, asking for help",
    icon: Compass,
    color: "signal"
  },
  {
    id: "adaptive",
    title: "Smart practice",
    desc: "Adapts to your mistakes, recycles vocabulary, uses your estimated level",
    icon: SparklesIcon,
    color: "arc"
  },
];

const providers = [
  { name: "OpenAI", models: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"], keyRequired: true },
  { name: "Anthropic", models: ["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"], keyRequired: true },
  { name: "Google Gemini", models: ["gemini-2.0-flash", "gemini-2.5-flash"], keyRequired: true },
  { name: "OpenRouter", models: ["openai/gpt-4o-mini", "anthropic/claude-3.5-haiku", "google/gemini-2.0-flash-001"], keyRequired: true },
  { name: "Custom OpenAI-compatible", models: ["(any)"], keyRequired: false },
  { name: "Ollama (local)", models: ["llama3.2", "qwen2.5:7b"], keyRequired: false },
];

const levels = [
  { id: "beginner", label: "Beginner", hint: "A1–A2", desc: "Simple words, short sentences, one question at a time" },
  { id: "intermediate", label: "Intermediate", hint: "B1", desc: "Natural English, moderate length, thoughtful follow-ups" },
  { id: "advanced", label: "Advanced", hint: "B2+", desc: "Idiomatic English, richer vocab, opinions and reasons" },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative mx-auto max-w-4xl px-4 py-16 lg:py-24">
        <div className="text-center animate-fade-up">
          <div className="flex items-center justify-center gap-3 mb-6">
            <ArcReactor size={48} />
            <div>
              <p className="hud-label text-arc-300">Jingo // Personal English Coach</p>
              <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-wide text-ink-50 mt-1">
                Learn English by <span className="text-arc-300 text-glow-arc">speaking</span>, not studying
              </h1>
            </div>
          </div>
          <p className="mx-auto max-w-2xl text-lg lg:text-xl leading-relaxed text-ink-300 mb-8">
            A private, local-first web app for Telugu speakers. Practice real conversations with an AI coach —
            get gentle corrections with Telugu meanings for new words, track progress, and build confidence one chat at a time.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className="hud-btn-gold px-6 py-3">
              Start Practising
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="#quickstart" className="hud-btn-ghost px-6 py-3">
              Quick Start
            </Link>
          </div>
        </div>
      </section>

      {/* What is Jingo */}
      <section id="what" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">What is Jingo</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Your AI conversation partner that <span className="text-gold-300">listens, corrects, and remembers</span>
          </h2>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<MessageSquare className="h-6 w-6" />}
              title="Real Conversations"
              desc="Talk by text or voice. The coach replies naturally, stays in character for roleplays, and keeps guided topics on track."
            />
            <FeatureCard
              icon={<Zap className="h-6 w-6" />}
              title="Gentle Corrections"
              desc="Each message can show what you said, a better version, a short English explanation, and the error category — no red ink, just guidance."
            />
            <FeatureCard
              icon={<Brain className="h-6 w-6" />}
              title="Vocabulary with Telugu Meanings"
              desc="Useful words from the chat are saved automatically with Telugu script meanings shown right in the conversation."
            />
            <FeatureCard
              icon={<SparklesIcon className="h-6 w-6" />}
              title="Smart Practice Mode"
              desc="The coach adapts to your recent mistakes, target words, and estimated level — so every session works on what you actually need."
            />
            <FeatureCard
              icon={<Shield className="h-6 w-6" />}
              title="100% Local & Private"
              desc="Your API key stays in browser localStorage. Conversations live in a local SQLite file. No accounts, no cloud, no tracking."
            />
            <FeatureCard
              icon={<Database className="h-6 w-6" />}
              title="Progress Dashboard"
              desc="Streaks, skill bars (grammar, vocab, fluency, task), 14-day chart, recurring mistakes, word bank, and full transcript history."
            />
          </div>
        </div>
      </section>

      {/* Practice Modes */}
      <section id="modes" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">Practice Modes</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Four ways to practise, each with a <span className="text-arc-300">distinct coaching style</span>
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            {modes.map((mode, i) => (
              <ModeCard key={mode.id} mode={mode} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Levels */}
      <section id="levels" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">Proficiency Levels</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Choose your level — the coach adjusts <span className="text-gold-300">vocabulary, sentence length, and question depth</span>
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            {levels.map((level, i) => (
              <LevelCard key={level.id} level={level} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* AI Providers */}
      <section id="providers" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">AI Configuration</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Bring your own key — <span className="text-arc-300">6 providers supported</span>
          </h2>

          <div className="hud-panel p-6 mb-6">
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <Key className="h-5 w-5 text-arc-400" />
              <h3 className="font-display text-lg font-semibold text-ink-50">How it works</h3>
            </div>
            <ul className="space-y-3 text-ink-300">
              <li className="flex items-start gap-3"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-arc-400" /> Key saved only in <code className="font-mono text-[12px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">localStorage</code> (key: <code className="font-mono text-[12px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">jingo.aiConfig.v1</code>)</li>
              <li className="flex items-start gap-3"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-arc-400" /> Sent per request to your local Next.js server → forwarded to provider → never logged or stored</li>
              <li className="flex items-start gap-3"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-arc-400" /> Provider errors are redacted before showing to you</li>
              <li className="flex items-start gap-3"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-arc-400" /> <strong>Remove saved settings</strong> in Settings clears it instantly — use before leaving a shared computer</li>
            </ul>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {providers.map((provider, i) => (
              <ProviderCard key={provider.name} provider={provider} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quickstart" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">Quick Start</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Running in <span className="text-signal-300">5 minutes</span>
          </h2>

          <div className="space-y-6">
            <StepCard
              number={1}
              title="Prerequisites"
              content={
                <>
                  <p className="text-ink-300 mb-3">You need:</p>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2 text-ink-100"><code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">Node.js 24+</code> (built-in <code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">node:sqlite</code>)</li>
                    <li className="flex items-center gap-2 text-ink-100"><code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">pnpm</code> (lockfile: <code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">pnpm-lock.yaml</code>)</li>
                  </ul>
                </>
              }
            />

            <StepCard
              number={2}
              title="Install & Run"
              content={
                <div className="space-y-3">
                  <pre className="hud-panel p-4 overflow-x-auto"><code className="language-bash">git clone &lt;repo-url&gt;
cd jingo
pnpm install
pnpm dev</code></pre>
                  <p className="text-ink-300">Open <a href="http://localhost:3000" className="text-arc-300 hover:text-arc-100 underline">http://localhost:3000</a></p>
                </div>
              }
            />

            <StepCard
              number={3}
              title="Configure AI"
              content={
                <ul className="space-y-2 text-ink-100">
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold-400" /> Go to <strong>Settings</strong></li>
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold-400" /> Pick provider, enter model &amp; API key (empty for Ollama/Custom)</li>
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold-400" /> Click <strong>Test connection</strong> → should show success</li>
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold-400" /> Click <strong>Save settings</strong></li>
                </ul>
              }
            />

            <StepCard
              number={4}
              title="Start Talking"
              content={
                <ul className="space-y-2 text-ink-100">
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-signal-400" /> Go to <strong>Talk</strong></li>
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-signal-400" /> Choose mode + level</li>
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-signal-400" /> Click <strong>Start talking</strong></li>
                  <li className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-signal-400" /> Type or tap the mic to speak</li>
                </ul>
              }
            />
          </div>
        </div>
      </section>

      {/* Voice & Features */}
      <section id="features" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">Built-in Features</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Everything you need for <span className="text-arc-300">daily speaking practice</span>
          </h2>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<Mic className="h-6 w-6" />}
              title="Voice Input"
              desc="Browser speech recognition (Chrome/Edge best). iOS Safari: tap mic, speak immediately. Offline voice pack supported."
            />
            <FeatureCard
              icon={<Zap className="h-6 w-6" />}
              title="Auto-Speak Replies"
              desc="Toggle to hear coach replies aloud. Per-message listen button. Voice preference saved locally."
            />
            <FeatureCard
              icon={<SparklesIcon className="h-6 w-6" />}
              title="Hints"
              desc="Get a short English nudge without the full answer. Shows in a dismissible gold callout."
            />
            <FeatureCard
              icon={<SparklesIcon className="h-6 w-6" />}
              title="Suggested Replies"
              desc="2–3 natural responses under each coach message — click to send instantly."
            />
            <FeatureCard
              icon={<Database className="h-6 w-6" />}
              title="Export Backup"
              desc="Download all sessions, messages, and vocabulary as JSON. No API keys included."
            />
            <FeatureCard
              icon={<Shield className="h-6 w-6" />}
              title="Session Detail"
              desc="Reopen any conversation. Finish unfinished ones. Delete keeps your word bank."
            />
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="mx-auto max-w-4xl px-4 py-12 lg:py-16 border-t border-arc-400/10">
        <div className="animate-fade-up">
          <p className="hud-label mb-4">Privacy & Security</p>
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-8">
            Your data stays <span className="text-signal-300">on your machine</span>
          </h2>

          <div className="hud-panel-quiet p-6 space-y-4">
            <PrivacyRow icon={<Shield className="h-5 w-5" />} title="No accounts" desc="No signup, no login, no email, no tracking." />
            <PrivacyRow icon={<Key className="h-5 w-5" />} title="BYOK — key never leaves browser" desc="Stored in localStorage, sent only to your local server per request, never logged." />
            <PrivacyRow icon={<Database className="h-5 w-5" />} title="Local SQLite" desc='Conversations in <code className="font-mono text-[12px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">data/jingo.db</code>. Exports exclude AI config.' />
            <PrivacyRow icon={<Globe className="h-5 w-5" />} title="Localhost only" desc="Not designed for public exposure. Add auth before putting online." />
            <PrivacyRow icon={<SparklesIcon className="h-5 w-5" />} title="Voice is browser-native" desc="Web Speech API — Chrome/Edge may use cloud recognition; offline voice runs locally when available." />
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="mx-auto max-w-4xl px-4 py-16 lg:py-24 border-t border-arc-400/10">
        <div className="text-center animate-fade-up">
          <ArcReactor size={64} className="mx-auto mb-6" />
          <h2 className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-4">
            Ready to start your <span className="text-arc-300">first conversation</span>?
          </h2>
          <p className="mx-auto max-w-xl text-lg text-ink-300 mb-8">
            No accounts. No cloud. Just you, your AI key, and daily English practice that adapts to you.
          </p>
          <Link href="/" className="hud-btn-gold px-8 py-4 text-lg">
            Start Practising
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}

// Component helpers
function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="hud-panel p-5 h-full transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04]">
      <div className="text-arc-400 mb-3">{icon}</div>
      <h3 className="font-display text-lg font-semibold text-ink-50 mb-2">{title}</h3>
      <p className="text-[14px] leading-relaxed text-ink-300">{desc}</p>
    </div>
  );
}

function ModeCard({ mode, index }: { mode: typeof modes[0]; index: number }) {
  const colors: Record<ModeColor, string> = {
    arc: "border-arc-400/30 bg-arc-400/10 text-arc-200",
    gold: "border-gold-400/30 bg-gold-400/10 text-gold-200",
    signal: "border-signal-400/30 bg-signal-400/10 text-signal-300",
  };
  const Icon = mode.icon;
  return (
    <div className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all" style={{ animationDelay: `${80 * (index + 1)}ms` }}>
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${colors[mode.color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-lg font-semibold text-ink-50">{mode.title}</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-300">{mode.desc}</p>
        </div>
      </div>
    </div>
  );
}

function LevelCard({ level, index }: { level: typeof levels[0]; index: number }) {
  return (
    <div className="hud-panel p-5 group hover:border-gold-400/40 hover:bg-gold-400/[0.04] transition-all" style={{ animationDelay: `${80 * (index + 1)}ms` }}>
      <div className="flex items-baseline gap-2 mb-3">
        <span className="font-display text-xl font-bold text-gold-300">{level.label}</span>
        <span className="font-mono text-[11px] text-ink-400">{level.hint}</span>
      </div>
      <p className="text-[14px] leading-relaxed text-ink-300">{level.desc}</p>
    </div>
  );
}

function ProviderCard({ provider, index }: { provider: typeof providers[0]; index: number }) {
  return (
    <div className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all" style={{ animationDelay: `${80 * (index + 1)}ms` }}>
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h3 className="font-display text-lg font-semibold text-ink-50">{provider.name}</h3>
        <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
          provider.keyRequired
            ? "border-ember-400/30 bg-ember-400/10 text-ember-200"
            : "border-signal-400/30 bg-signal-400/10 text-signal-300"
        }`}>
          {provider.keyRequired ? "Key required" : "No key"}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {provider.models.map((model) => (
          <span key={model} className="font-mono text-[11px] bg-abyss/60 border border-arc-400/15 rounded px-2 py-0.5 text-ink-300">
            {model}
          </span>
        ))}
      </div>
    </div>
  );
}

function StepCard({ number, title, content }: { number: number; title: string; content: React.ReactNode }) {
  return (
    <div className="hud-panel p-5 relative pl-14">
      <span className="absolute left-5 top-5 font-display text-2xl font-bold text-arc-400/30">{number}.</span>
      <h3 className="font-display text-xl font-semibold text-ink-50 mb-3">{title}</h3>
      <div className="ml-8">{content}</div>
    </div>
  );
}

function PrivacyRow({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-arc-400/20 bg-arc-400/10 text-arc-300">
        {icon}
      </div>
      <div>
        <h4 className="font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-50">{title}</h4>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-300">{desc}</p>
      </div>
    </div>
  );
}