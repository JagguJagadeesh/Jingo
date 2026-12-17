import { Metadata } from "next";
import Link from "next/link";
import { compileMDX } from "next-mdx-remote/rsc";
import { DocsLayout } from "@/components/docs-layout";
import { mdxComponents } from "@/components/mdx-components";
import { ArcReactor } from "@/components/hud";
import { readFileSync } from "fs";
import { join } from "path";

export const metadata: Metadata = {
  title: "Documentation | Jingo",
  description: "Complete documentation for Jingo — a personal English speaking coach with AI conversation practice and progress tracking.",
};

async function getContent() {
  const filePath = join(process.cwd(), "README.md");
  const source = readFileSync(filePath, "utf-8");
  const { content } = await compileMDX({ source, components: mdxComponents, options: { parseFrontmatter: true } });
  return content;
}

export default async function DocsHomePage() {
  const content = await getContent();

  return (
    <DocsLayout currentPath="/docs">
      <article className="animate-fade-up">
        <header className="mb-10">
          <p className="hud-label mb-3">Jingo // Personal English Coach</p>
          <h1 className="font-display text-4xl font-bold tracking-wide text-ink-50 mb-4">
            Documentation
          </h1>
          <p className="text-[16px] leading-relaxed text-ink-300 max-w-2xl">
            Complete guides for setting up, customizing, and understanding Jingo — a private, local-first web app for Telugu speakers learning English through AI conversation practice.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-12">
          <Link href="/docs/quickstart" className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-arc-400/30 bg-arc-400/10 text-arc-300">
                <span className="font-display text-xl font-bold">1</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink-50">Quick Start</h3>
            </div>
            <p className="text-sm text-ink-300">Get running in 5 minutes with Node.js 24+ and pnpm.</p>
          </Link>

          <Link href="/docs/architecture" className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-gold-400/30 bg-gold-400/10 text-gold-300">
                <span className="font-display text-xl font-bold">2</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink-50">Architecture</h3>
            </div>
            <p className="text-sm text-ink-300">Request flows, AI layer, database, progress calculations, privacy model.</p>
          </Link>

          <Link href="/docs/api" className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-signal-400/30 bg-signal-400/10 text-signal-300">
                <span className="font-display text-xl font-bold">3</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink-50">API Reference</h3>
            </div>
            <p className="text-sm text-ink-300">Every endpoint with request/response shapes and error codes.</p>
          </Link>

          <Link href="/docs/design" className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-arc-400/30 bg-arc-400/10 text-arc-300">
                <span className="font-display text-xl font-bold">4</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink-50">Design System</h3>
            </div>
            <p className="text-sm text-ink-300">JARVIS-style HUD tokens, components, screen anatomy, UI checklist.</p>
          </Link>

          <Link href="/docs/development" className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-gold-400/30 bg-gold-400/10 text-gold-300">
                <span className="font-display text-xl font-bold">5</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink-50">Development</h3>
            </div>
            <p className="text-sm text-ink-300">Setup, mock AI testing, recipes, troubleshooting, git workflow.</p>
          </Link>

          <Link href="/docs/testing" className="hud-panel p-5 group hover:border-arc-400/40 hover:bg-arc-400/[0.04] transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-ember-400/30 bg-ember-400/10 text-ember-300">
                <span className="font-display text-xl font-bold">6</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink-50">Testing</h3>
            </div>
            <p className="text-sm text-ink-300">12-step end-to-end checklist with mock provider.</p>
          </Link>
        </div>

        <div className="hud-panel-quiet border border-arc-400/12 p-6">
          <div className="flex items-center gap-3 mb-4">
            <ArcReactor size={32} />
            <h2 className="font-display text-xl font-bold text-ink-50">Project Status</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400" />
              <span className="text-ink-100">Core features complete</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400" />
              <span className="text-ink-100">4 practice modes</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400" />
              <span className="text-ink-100">6 AI providers</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400" />
              <span className="text-ink-100">Voice input/output</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400" />
              <span className="text-ink-100">Progress dashboard</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400" />
              <span className="text-ink-100">Export/import backup</span>
            </div>
          </div>
        </div>

        <hr className="hud-line my-10" />

        {content}
      </article>
    </DocsLayout>
  );
}