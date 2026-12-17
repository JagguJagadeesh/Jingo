"use client";

import { BarChart3, BookOpen, MessageCircle, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { ArcReactor } from "@/components/hud";

const navItems = [
  { href: "/", label: "Talk", code: "01", icon: MessageCircle },
  { href: "/progress", label: "Progress", code: "02", icon: BarChart3 },
  { href: "/settings", label: "Settings", code: "03", icon: Settings },
  { href: "/docs", label: "Docs", code: "04", icon: BookOpen },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Docs pages render their own full-screen shell (sidebar + docs header).
  if (pathname === "/docs" || pathname.startsWith("/docs/")) {
    return <>{children}</>;
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:border focus:border-arc-300 focus:bg-void focus:px-4 focus:py-2 focus:font-display focus:text-xs focus:uppercase focus:tracking-[0.14em] focus:text-arc-100"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-arc-400/15 bg-void/80 backdrop-blur-xl">
        <div className="h-px bg-gradient-to-r from-transparent via-arc-400/70 to-transparent" />
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center drop-shadow-[0_0_10px_rgba(46,215,255,0.45)] transition-transform duration-500 group-hover:rotate-45">
              <ArcReactor size={38} />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[17px] font-bold tracking-[0.24em] text-ink-50 text-glow-arc">
                JINGO
              </span>
              <span className="hud-label mt-1.5 text-[8px] tracking-[0.24em] text-arc-300/70">
                English {/* Practice Core */}
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <nav className="hidden h-16 items-stretch gap-6 sm:flex" aria-label="Primary">
              {navItems.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex items-center gap-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors ${
                      active ? "text-arc-200" : "text-ink-300 hover:text-arc-100"
                    }`}
                  >
                    <span
                      className={`font-mono text-[9px] tracking-normal transition-colors ${
                        active ? "text-arc-400" : "text-ink-500 group-hover:text-arc-500"
                      }`}
                    >
                      {item.code}
                    </span>
                    {item.label}
                    {active ? (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-arc-400 shadow-[0_0_14px_rgba(46,215,255,0.95)]" />
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <span
              className="hidden items-center gap-2 lg:flex"
              title="Everything runs on this computer"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-signal-400 text-signal-400 shadow-[0_0_8px_#3cf5aa] animate-pulse-dot" />
              <span className="hud-label text-[9px] text-signal-400/90">Local Core</span>
            </span>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-8 outline-none sm:px-8 sm:pb-16 sm:pt-10"
      >
        {children}
      </main>

      <footer className="hidden border-t border-arc-400/10 sm:block">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-8 py-4">
          <span className="hud-label text-[9px] text-ink-500">
            Jingo {/* Personal English Protocol */}
          </span>
          <span className="hud-label text-[9px] text-ink-500">Data stays on this machine</span>
        </div>
      </footer>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-arc-400/20 bg-void/85 px-4 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl sm:hidden"
        aria-label="Primary mobile"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-w-16 flex-col items-center gap-1 px-3 py-1.5 font-display text-[9px] uppercase tracking-[0.16em] transition-colors ${
                  active ? "text-arc-200" : "text-ink-400"
                }`}
              >
                {active ? (
                  <span className="absolute -top-1.5 h-[2px] w-8 bg-arc-400 shadow-[0_0_12px_rgba(46,215,255,0.95)]" />
                ) : null}
                <Icon
                  className={`h-5 w-5 ${active ? "drop-shadow-[0_0_8px_rgba(46,215,255,0.7)]" : ""}`}
                  strokeWidth={active ? 2.2 : 1.8}
                />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
