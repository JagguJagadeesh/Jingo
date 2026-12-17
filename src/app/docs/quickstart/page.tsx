import { Metadata } from "next";
import { DocsLayout } from "@/components/docs-layout";

export const metadata: Metadata = {
  title: "Quick Start | Jingo Docs",
  description: "Get Jingo running in 5 minutes with Node.js 24+ and pnpm.",
};

export default async function QuickStartPage() {
  return (
    <DocsLayout currentPath="/docs/quickstart">
      <article className="animate-fade-up">
        <header className="mb-10">
          <p className="hud-label mb-3">Getting Started</p>
          <h1 className="font-display text-4xl font-bold tracking-wide text-ink-50 mb-4">Quick Start</h1>
          <p className="text-[16px] leading-relaxed text-ink-300 max-w-2xl">Get Jingo running locally in under 5 minutes.</p>
        </header>

        <section className="hud-panel p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink-50 mb-4">Prerequisites</h2>
          <ul className="space-y-2 text-ink-100">
            <li className="flex items-center gap-2"><code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">Node.js 24+</code> (uses built-in <code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">node:sqlite</code>)</li>
            <li className="flex items-center gap-2"><code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">pnpm</code> (lockfile is <code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">pnpm-lock.yaml</code>)</li>
          </ul>
        </section>

        <section className="hud-panel p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink-50 mb-4">Install & Run</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-ink-300 mb-2">Clone and install dependencies:</p>
              <pre className="hud-panel p-4 overflow-x-auto"><code className="language-bash">git clone &lt;your-repo-url&gt;
cd jingo
pnpm install</code></pre>
            </div>
            <div>
              <p className="text-sm text-ink-300 mb-2">Start the development server:</p>
              <pre className="hud-panel p-4 overflow-x-auto"><code className="language-bash">pnpm dev</code></pre>
            </div>
            <div>
              <p className="text-sm text-ink-300 mb-2">Open <a href="http://localhost:3000" className="text-arc-300 hover:text-arc-100 underline">http://localhost:3000</a> in your browser.</p>
            </div>
          </div>
        </section>

        <section className="hud-panel p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink-50 mb-4">First-Time Setup</h2>
          <ol className="space-y-4 list-decimal list-inside ml-4 text-ink-100">
            <li>Go to <strong>Settings</strong> (bottom nav on mobile, sidebar on desktop).</li>
            <li>Choose your AI provider: <strong>OpenAI</strong>, <strong>Anthropic</strong>, <strong>Google Gemini</strong>, <strong>OpenRouter</strong>, <strong>Custom OpenAI-compatible</strong>, or <strong>Ollama (local)</strong>.</li>
            <li>Enter your model name and API key (leave empty for Ollama/Custom if not required).</li>
            <li>Click <strong>Test connection</strong> — you should see "Connected successfully."</li>
            <li>Click <strong>Save settings</strong>.</li>
            <li>Go to <strong>Talk</strong>, choose a mode and level, click <strong>Start talking</strong>.</li>
          </ol>
        </section>

        <section className="hud-panel p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink-50 mb-4">Production Build</h2>
          <pre className="hud-panel p-4 overflow-x-auto"><code className="language-bash">pnpm build
pnpm start</code></pre>
          <p className="text-sm text-ink-300 mt-3">Then open <a href="http://localhost:3000" className="text-arc-300 hover:text-arc-100 underline">http://localhost:3000</a>.</p>
        </section>

        <section className="hud-panel p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink-50 mb-4">Port Configuration</h2>
          <p className="text-ink-300 mb-2">Default port is <code className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5">3000</code>. To change:</p>
          <pre className="hud-panel p-4 overflow-x-auto"><code className="language-bash">pnpm dev -- -p 3001</code></pre>
        </section>

        <section className="hud-panel p-6">
          <h2 className="font-display text-xl font-bold text-ink-50 mb-4">Next Steps</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <a href="/docs/configuration" className="hud-btn-ghost px-4 py-3 text-left">
              <h3 className="font-display text-lg font-semibold text-ink-50 mb-1">Configuration</h3>
              <p className="text-sm text-ink-300">Environment variables, database path, AI provider details</p>
            </a>
            <a href="/docs/architecture" className="hud-btn-ghost px-4 py-3 text-left">
              <h3 className="font-display text-lg font-semibold text-ink-50 mb-1">Architecture</h3>
              <p className="text-sm text-ink-300">Request flows, AI layer, database schema, progress calculations</p>
            </a>
          </div>
        </section>
      </article>
    </DocsLayout>
  );
}