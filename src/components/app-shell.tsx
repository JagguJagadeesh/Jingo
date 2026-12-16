"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, MessageCircle, Settings } from "lucide-react";
import type { ReactNode } from "react";

const navItems = [
  { href: "/", label: "Talk", icon: MessageCircle },
  { href: "/progress", label: "Progress", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-cream-200 bg-cream-50/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-5 sm:px-6">
          <Link href="/" className="flex items-baseline gap-2.5">
            <span className="font-display text-xl leading-none text-ink-950">Maatalu</span>
            <span className="hidden text-xs text-ink-500 sm:inline">Telugu → English</span>
          </Link>

          <nav className="hidden h-full items-stretch gap-6 sm:flex">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center border-b-2 text-sm transition-colors ${
                    active
                      ? "border-ink-950 font-semibold text-ink-950"
                      : "border-transparent text-ink-600 hover:text-ink-950"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-24 pt-7 sm:px-6 sm:pb-14 sm:pt-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-cream-200 bg-cream-50/95 px-4 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-16 flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] ${
                  active ? "font-semibold text-teal-800" : "text-ink-500"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
