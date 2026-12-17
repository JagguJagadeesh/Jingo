"use client";

import { CircleCheck, Target, AlertCircle, Info, Check, ArrowRight, Sparkles, ShieldCheck, PlugZap, Trash2, Download, RefreshCw, Loader2, X, ChevronRight } from "lucide-react";
import { ArcReactor } from "@/components/hud";
import { RadialGauge } from "@/components/hud";
import { SkillBar } from "@/components/skill-bar";
import Link from "next/link";

export const mdxComponents = {
  // Headings
  h1: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1 {...props} className="font-display text-3xl font-bold tracking-wide text-ink-50 mb-6 mt-10 pb-3 border-b border-arc-400/15" />
  ),
  h2: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2 {...props} className="font-display text-2xl font-bold tracking-wide text-ink-50 mb-4 mt-10 pb-2 border-b border-arc-400/10" />
  ),
  h3: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 {...props} className="font-display text-xl font-bold tracking-wide text-ink-50 mb-3 mt-8" />
  ),
  h4: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h4 {...props} className="font-display text-lg font-bold tracking-wide text-ink-100 mb-2 mt-6" />
  ),

  // Text
  p: ({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p {...props} className="text-[15px] leading-relaxed text-ink-100 mb-4" />
  ),
  strong: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <strong {...props} className="font-semibold text-ink-50" />
  ),
  em: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <em {...props} className="italic text-ink-200" />
  ),
  code: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <code {...props} className="font-mono text-[13px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5 text-arc-200" />
  ),
  pre: ({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) => (
    <pre {...props} className="hud-panel overflow-x-auto p-4 mb-6 text-[13px] leading-relaxed">
      {children}
    </pre>
  ),
  blockquote: ({ children, ...props }: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote {...props} className="border-l-2 border-l-arc-400/50 pl-4 my-4 italic text-ink-300">
      {children}
    </blockquote>
  ),

  // Lists
  ul: ({ children, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul {...props} className="list-disc list-inside space-y-2 mb-4 ml-4 text-ink-100" />
  ),
  ol: ({ children, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol {...props} className="list-decimal list-inside space-y-2 mb-4 ml-4 text-ink-100" />
  ),
  li: ({ children, ...props }: React.HTMLAttributes<HTMLLIElement>) => (
    <li {...props} className="leading-relaxed" />
  ),

  // Links
  a: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a
      href={href}
      {...props}
      className="text-arc-300 hover:text-arc-100 underline underline-offset-2 transition-colors"
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
    />
  ),

  // Tables
  table: ({ children, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="overflow-x-auto my-6">
      <table {...props} className="w-full border-collapse hud-panel-quiet" />
    </div>
  ),
  thead: ({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <thead {...props} className="border-b border-arc-400/15 bg-abyss/60" />
  ),
  tbody: ({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <tbody {...props} className="divide-y divide-arc-400/10" />
  ),
  th: ({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <th {...props} className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200 px-3 py-2.5 text-left" />
  ),
  td: ({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <td {...props} className="text-[13px] text-ink-100 px-3 py-2.5" />
  ),
  tr: ({ children, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
    <tr {...props} className="hover:bg-arc-400/03 transition-colors" />
  ),

  // Horizontal rule
  hr: ({ ...props }: React.HTMLAttributes<HTMLHRElement>) => (
    <hr {...props} className="hud-line my-8" />
  ),

  // Custom components for docs
  Callout: ({ type = "arc", title, children, icon }: {
    type?: "arc" | "gold" | "ember" | "signal";
    title?: string;
    children: React.ReactNode;
    icon?: React.ReactNode;
  }) => {
    const configs = {
      arc: { border: "border-arc-400/28", bg: "bg-arc-400/07", text: "text-arc-100", icon: Info, iconColor: "text-arc-300" },
      gold: { border: "border-gold-400/30", bg: "bg-gold-400/07", text: "text-gold-200", icon: Sparkles, iconColor: "text-gold-300" },
      ember: { border: "border-ember-400/32", bg: "bg-ember-400/08", text: "text-ember-200", icon: AlertCircle, iconColor: "text-ember-300" },
      signal: { border: "border-signal-400/30", bg: "bg-signal-400/07", text: "text-signal-300", icon: Check, iconColor: "text-signal-400" },
    };
    const config = configs[type];
    const Icon = config.icon;
    return (
      <div className={`hud-callout hud-callout-${type} my-6 flex gap-3`} role={type === "ember" ? "alert" : "status"}>
        {icon || <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${config.iconColor}`} />}
        <div className="flex-1 min-w-0">
          {title && <p className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] mb-1">{title}</p>}
          <div className="text-sm leading-relaxed">{children}</div>
        </div>
      </div>
    );
  },

  CodeBlock: ({ language, children, filename }: {
    language?: string;
    children: string;
    filename?: string;
  }) => {
    const showFilename = filename && (
      <div className="flex items-center justify-between border-b border-arc-400/12 bg-abyss/60 px-3 py-2">
        <span className="font-mono text-[11px] text-ink-400">{filename}</span>
        <span className="font-mono text-[10px] text-ink-500">{language || "text"}</span>
      </div>
    );
    return (
      <div className="hud-panel my-6 overflow-hidden">
        {showFilename}
        <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed"><code className={`language-${language || "text"}`}>{children}</code></pre>
      </div>
    );
  },

  // API endpoint card
  Endpoint: ({ method, path, description }: {
    method: "GET" | "POST" | "DELETE" | "PUT" | "PATCH";
    path: string;
    description: string;
  }) => {
    const methodColors = {
      GET: "bg-signal-400/15 text-signal-300 border-signal-400/30",
      POST: "bg-arc-400/15 text-arc-300 border-arc-400/30",
      DELETE: "bg-ember-400/15 text-ember-300 border-ember-400/30",
      PUT: "bg-gold-400/15 text-gold-300 border-gold-400/30",
      PATCH: "bg-gold-400/15 text-gold-300 border-gold-400/30",
    };
    return (
      <div className={`hud-panel my-4 p-4 border ${methodColors[method]}`}>
        <div className="flex items-baseline gap-3 flex-wrap mb-2">
          <span className={`font-display text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${methodColors[method]}`}>{method}</span>
          <code className="font-mono text-[13px] text-ink-100 bg-abyss/60 px-2 py-0.5 rounded border border-arc-400/15">{path}</code>
        </div>
        <p className="text-sm text-ink-300">{description}</p>
      </div>
    );
  },

  // Parameter table row
  ParamRow: ({ name, type, required, description }: {
    name: string;
    type: string;
    required?: boolean;
    description: string;
  }) => (
    <tr>
      <td><code className="font-mono text-[12px] text-arc-200">{name}</code>{required && <span className="ml-1.5 text-ember-300 font-mono text-[10px]">(required)</span>}</td>
      <td><code className="font-mono text-[11px] text-ink-400">{type}</code></td>
      <td className="text-ink-300">{description}</td>
    </tr>
  ),

  // Feature card
  FeatureCard: ({ title, description, icon }: {
    title: string;
    description: string;
    icon?: React.ReactNode;
  }) => (
    <div className="hud-panel p-5 h-full transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04]">
      {icon && <div className="mb-3 text-arc-400">{icon}</div>}
      <h4 className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200 mb-2">{title}</h4>
      <p className="text-[13px] leading-relaxed text-ink-300">{description}</p>
    </div>
  ),

  // Version badge
  VersionBadge: ({ version, label = "Version" }: { version: string; label?: string }) => (
    <span className="inline-flex items-center gap-1.5 rounded border border-arc-400/25 bg-arc-400/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-arc-200">
      {label}: {version}
    </span>
  ),

  // Keyboard key
  Kbd: ({ children }: { children: React.ReactNode }) => (
    <kbd className="font-mono text-[11px] bg-abyss/60 border border-arc-400/15 rounded px-1.5 py-0.5 text-ink-200">
      {children}
    </kbd>
  ),

  // Step in a procedure
  Step: ({ number, title, children }: {
    number: number;
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="hud-panel my-4 p-4 relative pl-12">
      <span className="absolute left-4 top-4 font-display text-xl font-bold text-arc-400/30">{number}.</span>
      <h4 className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200 mb-2">{title}</h4>
      <div className="text-sm text-ink-100 ml-8">{children}</div>
    </div>
  ),

  // Inline badge
  Badge: ({ variant = "arc", children }: {
    variant?: "arc" | "gold" | "ember" | "signal";
    children: React.ReactNode;
  }) => {
    const variants = {
      arc: "border-arc-400/30 bg-arc-400/10 text-arc-200",
      gold: "border-gold-400/30 bg-gold-400/10 text-gold-200",
      ember: "border-ember-400/30 bg-ember-400/10 text-ember-200",
      signal: "border-signal-400/30 bg-signal-400/10 text-signal-300",
    };
    return (
      <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${variants[variant]}`}>
        {children}
      </span>
    );
  },

  // Collapsible section
  Collapsible: ({ title, children, defaultOpen = false }: {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
  }) => {
    const [open, setOpen] = useState(defaultOpen);
    return (
      <details className="hud-panel my-4 group" open={defaultOpen}>
        <summary className="flex items-center justify-between p-4 cursor-pointer list-none">
          <h4 className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200">{title}</h4>
          <ChevronRight className="h-4 w-4 text-ink-400 transition-transform group-open:rotate-90" />
        </summary>
        <div className="px-4 pb-4 border-t border-arc-400/10 animate-fade-in">
          {children}
        </div>
      </details>
    );
  },
};

// Need to import useState for Collapsible
import { useState } from "react";