"use client";

import {
  BookOpen,
  Brain,
  ChevronDown,
  ChevronRight,
  Code,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { ArcReactor } from "@/shared/ui";
import { type DocPage, docPages, getDocPagesBySection } from "@/features/docs/lib/doc-types";

interface DocsLayoutProps {
  children: React.ReactNode;
  currentSlug: string;
  currentTitle: string;
}

const sectionOrder = [
  "Getting Started",
  "Core Concepts",
  "Practice Modes",
  "AI Providers",
  "Development",
  "Reference",
];

const orderedSlugs = sectionOrder.flatMap((section) =>
  docPages.filter((page) => page.section === section).map((page) => page.slug)
);

const sectionIcons: Record<string, React.ReactNode> = {
  "Getting Started": <BookOpen className="h-4 w-4" />,
  "Core Concepts": <Code className="h-4 w-4" />,
  "Practice Modes": <MessageSquare className="h-4 w-4" />,
  "AI Providers": <Brain className="h-4 w-4" />,
  Development: <Settings className="h-4 w-4" />,
  Reference: <Shield className="h-4 w-4" />,
};

function docHref(slug: string) {
  return slug === "introduction" ? "/docs/introduction" : `/docs/${slug}`;
}

export function DocsLayout({ children, currentSlug, currentTitle }: DocsLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const pathname = usePathname();

  const pagesBySection = getDocPagesBySection();

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const isActive = (slug: string) => {
    if (slug === "introduction") {
      return pathname === "/docs" || pathname === "/docs/introduction";
    }
    return pathname === `/docs/${slug}`;
  };

  return (
    <div className="relative min-h-screen bg-void">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-void/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`hud-panel-quiet fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] transform flex-col border-r border-arc-400/15 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Documentation navigation"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-arc-400/12 bg-abyss/60 px-4 py-4 lg:px-5">
          <Link
            href="/docs/introduction"
            className="flex items-center gap-2"
            aria-label="Jingo Docs Home"
          >
            <BookOpen className="h-5 w-5 text-arc-400" />
            <span className="font-display text-lg font-bold tracking-wide text-ink-50">
              Jingo Docs
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-ink-400 hover:text-arc-200 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          className="flex-1 space-y-3 overflow-y-auto px-3 py-4"
          aria-label="Documentation sections"
        >
          {sectionOrder.map((section) => {
            const pages = pagesBySection[section];
            if (!pages) return null;
            const isOpen = !collapsedSections[section];

            return (
              <div key={section} className="group">
                <button
                  type="button"
                  onClick={() => toggleSection(section)}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-2 transition-colors hover:bg-arc-400/08"
                  aria-expanded={isOpen}
                >
                  {sectionIcons[section] ?? <BookOpen className="h-4 w-4" />}
                  <span className="flex-1 text-left font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-300">
                    {section}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-ink-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isOpen && (
                  <ul className="ml-6 mt-1 space-y-0.5">
                    {pages.map((page) => {
                      const active = isActive(page.slug);
                      return (
                        <li key={page.slug}>
                          <Link
                            href={docHref(page.slug)}
                            className={`flex items-center gap-2 rounded px-2.5 py-1.5 text-sm transition-all ${
                              active
                                ? "-ml-2.5 border-l-2 border-l-arc-400 bg-arc-400/12 pl-2.5 text-arc-100"
                                : "text-ink-300 hover:bg-arc-400/08 hover:text-arc-200"
                            }`}
                            aria-current={active ? "page" : undefined}
                          >
                            <ChevronRight
                              className={`h-3 w-3 shrink-0 transition-transform ${
                                active ? "translate-x-0.5 text-arc-300" : "text-ink-500"
                              }`}
                            />
                            {page.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-arc-400/12 p-4 lg:px-5">
          <div className="mb-4 flex flex-wrap gap-2">
            <Link href="/" className="hud-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs">
              <LayoutDashboard className="h-3.5 w-3.5" />
              App
            </Link>
            <Link
              href="/settings"
              className="hud-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </Link>
            <Link
              href="/progress"
              className="hud-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <Code className="h-3.5 w-3.5" />
              Progress
            </Link>
          </div>

          <div className="border-t border-arc-400/10 pt-4">
            <p className="mb-2 font-mono text-[10px] text-ink-400">Jingo v0.1.0</p>
            <p className="text-[11px] text-ink-500">Private English coach for Telugu speakers</p>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col lg:pl-72">
        <header className="fixed left-0 right-0 top-0 z-40 border-b border-arc-400/12 bg-abyss/80 backdrop-blur-sm lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="hud-btn-ghost p-2"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/docs/introduction" className="flex items-center gap-2">
              <ArcReactor size={20} />
              <span className="font-display text-lg font-bold tracking-wide text-ink-50">
                Jingo Docs
              </span>
            </Link>
            <div className="w-10" />
          </div>
        </header>

        <div className="flex-1 pt-16 lg:pt-0">
          <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 lg:py-12">
            <header className="mb-10 animate-fade-up">
              <nav
                className="mb-4 flex items-center gap-1.5 text-sm text-ink-400"
                aria-label="Breadcrumb"
              >
                <Link href="/docs/introduction" className="transition-colors hover:text-arc-200">
                  Documentation
                </Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="font-medium text-ink-300">{currentTitle}</span>
              </nav>
              <h1 className="font-display text-3xl font-bold tracking-wide text-ink-50 lg:text-4xl">
                {currentTitle}
              </h1>
            </header>

            <article className="animate-fade-up prose max-w-none">{children}</article>

            <footer className="mt-16 border-t border-arc-400/10 pt-8">
              <p className="mb-4 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-arc-200">
                Continue reading
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <NextStepLink currentSlug={currentSlug} direction="prev" />
                <NextStepLink currentSlug={currentSlug} direction="next" />
              </div>
            </footer>
          </div>
        </div>
      </main>
    </div>
  );
}

function NextStepLink({
  currentSlug,
  direction,
}: {
  currentSlug: string;
  direction: "prev" | "next";
}) {
  const currentIndex = orderedSlugs.indexOf(currentSlug);
  const targetIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1;

  if (currentIndex === -1 || targetIndex < 0 || targetIndex >= orderedSlugs.length) return null;

  const targetPage: DocPage | undefined = docPages.find(
    (page) => page.slug === orderedSlugs[targetIndex]
  );
  if (!targetPage) return null;

  return (
    <Link
      href={docHref(targetPage.slug)}
      className={`hud-panel group p-4 transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04] ${
        direction === "next" ? "md:col-start-2" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="hud-label text-ink-400">{direction === "next" ? "Next" : "Previous"}</p>
          <h4 className="font-display text-lg font-semibold text-ink-50 transition-colors group-hover:text-arc-200">
            {targetPage.title}
          </h4>
        </div>
        <ChevronRight
          className={`h-5 w-5 text-ink-400 transition-transform group-hover:text-arc-300 ${
            direction === "prev" ? "rotate-180" : ""
          }`}
        />
      </div>
    </Link>
  );
}
