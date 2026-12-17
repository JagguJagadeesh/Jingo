"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, BookOpen, Code, LayoutDashboard, Settings, X } from "lucide-react";
import { useState } from "react";

export const docSections = [
  {
    title: "Getting Started",
    items: [
      { href: "/docs", label: "Introduction" },
      { href: "/docs/quickstart", label: "Quick Start" },
      { href: "/docs/configuration", label: "Configuration" },
    ],
  },
  {
    title: "Core Concepts",
    items: [
      { href: "/docs/architecture", label: "Architecture" },
      { href: "/docs/api", label: "API Reference" },
      { href: "/docs/design", label: "Design System" },
    ],
  },
  {
    title: "Development",
    items: [
      { href: "/docs/development", label: "Development Guide" },
      { href: "/docs/testing", label: "Testing & Mock AI" },
      { href: "/docs/recipes", label: "Common Recipes" },
    ],
  },
  {
    title: "Reference",
    items: [
      { href: "/docs/troubleshooting", label: "Troubleshooting" },
      { href: "/docs/privacy", label: "Privacy & Security" },
    ],
  },
] as const;

type DocSection = typeof docSections[number];

interface DocsLayoutProps {
  children: React.ReactNode;
  currentPath: string;
}

export function DocsLayout({ children, currentPath }: DocsLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/docs") return pathname === "/docs";
    return pathname.startsWith(href);
  };

  return (
    <div className="relative min-h-screen">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-void/80 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] hud-panel-quiet border-r border-arc-400/15 transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Documentation navigation"
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-arc-400/12 bg-abyss/60 px-4 py-4 lg:px-5">
            <Link href="/docs" className="flex items-center gap-2" aria-label="Jingo Docs Home">
              <BookOpen className="h-5 w-5 text-arc-400" />
              <span className="font-display text-lg font-bold tracking-wide text-ink-50">Jingo Docs</span>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded text-ink-400 hover:text-arc-200"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Documentation sections">
            {docSections.map((section) => (
              <div key={section.title}>
                <h3 className="hud-label mb-2 text-arc-300">{section.title}</h3>
                <ul className="space-y-1" role="list">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`flex items-center gap-2 rounded px-2.5 py-2 text-sm transition-all ${
                          isActive(item.href)
                            ? "bg-arc-400/12 text-arc-100 border-l-2 border-l-arc-400"
                            : "text-ink-300 hover:bg-arc-400/08 hover:text-arc-200"
                        }`}
                        aria-current={isActive(item.href) ? "page" : undefined}
                      >
                        <ArrowRight className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                          isActive(item.href) ? "translate-x-0.5 text-arc-300" : "text-ink-500"
                        }`} />
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {/* Footer links */}
          <div className="border-t border-arc-400/12 p-4 lg:px-5">
            <div className="flex flex-wrap gap-2">
              <Link href="/" className="hud-btn-ghost text-xs px-3 py-1.5">
                <LayoutDashboard className="h-3.5 w-3.5" />
                App
              </Link>
              <Link href="/settings" className="hud-btn-ghost text-xs px-3 py-1.5">
                <Settings className="h-3.5 w-3.5" />
                Settings
              </Link>
              <Link href="/progress" className="hud-btn-ghost text-xs px-3 py-1.5">
                <Code className="h-3.5 w-3.5" />
                Progress
              </Link>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="lg:pl-72 min-h-screen">
        {/* Mobile menu button */}
        <button
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden fixed top-4 left-4 z-50 hud-btn-ghost px-3 py-2"
          aria-label="Open navigation"
        >
          <BookOpen className="h-5 w-5" />
        </button>

        <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 lg:py-12">
          {children}
        </div>
      </main>
    </div>
  );
}