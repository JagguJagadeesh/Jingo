import {
  AlertCircle,
  Brain,
  Briefcase,
  Check,
  ChevronRight,
  Compass,
  Info,
  MessageSquare,
  Mic,
  Shield,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { ArcReactor, RadialGauge } from "@/shared/ui";
import { CopyButton } from "@/features/docs/components/mdx-copy-button";
import { SkillBar } from "@/features/progress/components/skill-bar";

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

export const mdxComponents = {
  // Headings
  h1: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1
      {...props}
      className="mb-6 mt-10 border-b border-arc-400/15 pb-3 font-display text-3xl font-bold tracking-wide text-ink-50"
    >
      {children}
    </h1>
  ),
  h2: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      {...props}
      className="mb-4 mt-10 border-b border-arc-400/10 pb-2 font-display text-2xl font-bold tracking-wide text-ink-50"
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 {...props} className="mb-3 mt-8 font-display text-xl font-bold tracking-wide text-ink-50">
      {children}
    </h3>
  ),
  h4: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h4 {...props} className="mb-2 mt-6 font-display text-lg font-bold tracking-wide text-ink-100">
      {children}
    </h4>
  ),

  // Text
  p: ({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p {...props} className="mb-4 text-[15px] leading-relaxed text-ink-100">
      {children}
    </p>
  ),
  strong: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <strong {...props} className="font-semibold text-ink-50">
      {children}
    </strong>
  ),
  em: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <em {...props} className="italic text-ink-200">
      {children}
    </em>
  ),
  code: ({ children, className, ...props }: React.HTMLAttributes<HTMLElement>) => {
    const isBlock = className?.includes("language-") || "data-language" in props;
    if (isBlock) {
      return (
        <code {...props} className={className}>
          {children}
        </code>
      );
    }
    return (
      <code
        {...props}
        className="rounded border border-arc-400/15 bg-abyss/60 px-1.5 py-0.5 font-mono text-[13px] text-arc-200"
      >
        {children}
      </code>
    );
  },
  pre: ({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) => {
    const language = (props as { "data-language"?: string })["data-language"] ?? "text";
    const codeString = extractText(children).replace(/\n$/, "");
    return (
      <div className="hud-panel my-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-arc-400/12 bg-abyss/60 px-3 py-2">
          <span className="font-mono text-[10px] text-ink-500">{language}</span>
          <CopyButton code={codeString} />
        </div>
        <pre {...props} className="overflow-x-auto p-4 text-[13px] leading-relaxed">
          {children}
        </pre>
      </div>
    );
  },
  blockquote: ({ children, ...props }: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote {...props} className="my-4 border-l-2 border-arc-400/50 pl-4 italic text-ink-300">
      {children}
    </blockquote>
  ),

  // Lists
  ul: ({ children, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul {...props} className="mb-4 ml-4 list-disc list-inside space-y-2 text-ink-100">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol {...props} className="mb-4 ml-4 list-decimal list-inside space-y-2 text-ink-100">
      {children}
    </ol>
  ),
  li: ({ children, ...props }: React.HTMLAttributes<HTMLLIElement>) => (
    <li {...props} className="leading-relaxed">
      {children}
    </li>
  ),

  // Links
  a: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    const isExternal = Boolean(href && (href.startsWith("http") || href.startsWith("mailto:")));
    return (
      <a
        href={href}
        {...props}
        className="text-arc-300 underline underline-offset-2 transition-colors hover:text-arc-100"
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  },

  // Tables
  table: ({ children, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="my-6 overflow-x-auto">
      <table {...props} className="hud-panel-quiet w-full border-collapse">
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <thead {...props} className="border-b border-arc-400/15 bg-abyss/60">
      {children}
    </thead>
  ),
  tbody: ({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <tbody {...props} className="divide-y divide-arc-400/10">
      {children}
    </tbody>
  ),
  th: ({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <th
      {...props}
      className="px-3 py-2.5 text-left font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200"
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <td {...props} className="px-3 py-2.5 text-[13px] text-ink-100">
      {children}
    </td>
  ),
  tr: ({ children, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
    <tr {...props} className="transition-colors hover:bg-arc-400/[0.03]">
      {children}
    </tr>
  ),

  // Horizontal rule
  hr: ({ ...props }: React.HTMLAttributes<HTMLHRElement>) => (
    <hr {...props} className="hud-line my-8" />
  ),

  // Icons referenced in MDX JSX expressions (for example `icon={<Zap />}`)
  MessageSquare,
  Brain,
  Zap,
  Mic,
  Shield,
  Terminal,
  Compass,
  Briefcase,

  // Shared HUD primitives
  ArcReactor,
  RadialGauge,
  SkillBar,

  // Custom components
  Callout: ({
    type = "arc",
    title,
    children,
    icon,
  }: {
    type?: "arc" | "gold" | "ember" | "signal";
    title?: string;
    children: React.ReactNode;
    icon?: React.ReactNode;
  }) => {
    const configs = {
      arc: { Icon: Info, iconColor: "text-arc-300" },
      gold: { Icon: Sparkles, iconColor: "text-gold-300" },
      ember: { Icon: AlertCircle, iconColor: "text-ember-300" },
      signal: { Icon: Check, iconColor: "text-signal-400" },
    };
    const config = configs[type] ?? configs.arc;
    const Icon = config.Icon;
    return (
      <div
        className={`hud-callout hud-callout-${type} my-6 flex gap-3`}
        role={type === "ember" ? "alert" : "status"}
      >
        {icon || <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${config.iconColor}`} />}
        <div className="min-w-0 flex-1">
          {title && (
            <p className="mb-1 font-display text-[10px] font-semibold uppercase tracking-[0.14em]">
              {title}
            </p>
          )}
          <div className="text-sm leading-relaxed">{children}</div>
        </div>
      </div>
    );
  },

  CodeBlock: ({
    children,
    filename,
    language,
  }: {
    children: React.ReactNode;
    filename?: string;
    language?: string;
  }) => {
    const codeString = extractText(children).replace(/\n$/, "");
    return (
      <div className="hud-panel my-6 overflow-hidden">
        {(filename || language) && (
          <div className="flex items-center justify-between border-b border-arc-400/12 bg-abyss/60 px-3 py-2">
            {filename && <span className="font-mono text-[11px] text-ink-400">{filename}</span>}
            {language && <span className="font-mono text-[10px] text-ink-500">{language}</span>}
            <CopyButton code={codeString} />
          </div>
        )}
        <div className="overflow-x-auto p-4 text-[13px] leading-relaxed">{children}</div>
      </div>
    );
  },

  Endpoint: ({
    method,
    path,
    description,
  }: {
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
    const colors = methodColors[method] ?? methodColors.GET;
    return (
      <div className={`hud-panel my-4 border p-4 ${colors}`}>
        <div className="mb-2 flex flex-wrap items-baseline gap-3">
          <span
            className={`rounded border px-2 py-0.5 font-display text-[10px] font-bold uppercase ${colors}`}
          >
            {method}
          </span>
          <code className="rounded border border-arc-400/15 bg-abyss/60 px-2 py-0.5 font-mono text-[13px] text-ink-100">
            {path}
          </code>
        </div>
        <p className="text-sm text-ink-300">{description}</p>
      </div>
    );
  },

  ParamRow: ({
    name,
    type,
    required,
    description,
    default: defaultValue,
  }: {
    name: string;
    type: string;
    required?: boolean;
    description: string;
    default?: string;
  }) => (
    <tr>
      <td className="px-3 py-2.5">
        <code className="font-mono text-[12px] text-arc-200">{name}</code>
        {required && (
          <span className="ml-1.5 font-mono text-[10px] text-ember-300">(required)</span>
        )}
        {defaultValue && (
          <span className="ml-1.5 font-mono text-[10px] text-ink-400">= {defaultValue}</span>
        )}
      </td>
      <td className="px-3 py-2.5">
        <code className="font-mono text-[11px] text-ink-400">{type}</code>
      </td>
      <td className="px-3 py-2.5 text-ink-300">{description}</td>
    </tr>
  ),

  FeatureCard: ({
    title,
    description,
    icon,
  }: {
    title: string;
    description: string;
    icon?: React.ReactNode;
  }) => (
    <div className="hud-panel h-full p-5 transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04]">
      {icon && <div className="mb-3 text-arc-400">{icon}</div>}
      <h4 className="mb-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200">
        {title}
      </h4>
      <p className="text-[13px] leading-relaxed text-ink-300">{description}</p>
    </div>
  ),

  VersionBadge: ({ version, label = "Version" }: { version: string; label?: string }) => (
    <span className="inline-flex items-center gap-1.5 rounded border border-arc-400/25 bg-arc-400/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-arc-200">
      {label}: {version}
    </span>
  ),

  Kbd: ({ children }: { children: React.ReactNode }) => (
    <kbd className="rounded border border-arc-400/15 bg-abyss/60 px-1.5 py-0.5 font-mono text-[11px] text-ink-200">
      {children}
    </kbd>
  ),

  Step: ({
    number,
    title,
    children,
  }: {
    number: number;
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="hud-panel relative my-4 p-4 pl-12">
      <span className="absolute left-4 top-4 font-display text-xl font-bold text-arc-400/30">
        {number}.
      </span>
      <h4 className="mb-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200">
        {title}
      </h4>
      <div className="ml-8 text-sm text-ink-100">{children}</div>
    </div>
  ),

  Badge: ({
    variant = "arc",
    children,
  }: {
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
      <span
        className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${variants[variant] ?? variants.arc}`}
      >
        {children}
      </span>
    );
  },

  Collapsible: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
  }) => (
    <details className="hud-panel group my-4">
      <summary className="flex cursor-pointer list-none items-center justify-between p-4">
        <h4 className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-arc-200">
          {title}
        </h4>
        <ChevronRight className="h-4 w-4 text-ink-400 transition-transform group-open:rotate-90" />
      </summary>
      <div className="border-t border-arc-400/10 px-4 pb-4">{children}</div>
    </details>
  ),

  Tabs: ({ children }: { children: React.ReactNode; defaultTab?: string }) => (
    <div className="my-6 space-y-4">{children}</div>
  ),

  Tab: ({ label, children }: { tab: string; label: string; children: React.ReactNode }) => (
    <div className="hud-panel p-4">
      <p className="hud-label mb-2">{label}</p>
      {children}
    </div>
  ),

  FeatureGrid: ({ children }: { children: React.ReactNode }) => (
    <div className="my-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{children}</div>
  ),

  IconFeature: ({
    icon,
    title,
    description,
  }: {
    icon: React.ReactNode;
    title: string;
    description: string;
  }) => (
    <div className="hud-panel h-full p-5 transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04]">
      <div className="mb-3 text-arc-400">{icon}</div>
      <h4 className="mb-2 font-display text-lg font-semibold text-ink-50">{title}</h4>
      <p className="text-[14px] leading-relaxed text-ink-300">{description}</p>
    </div>
  ),

  ProviderCard: ({
    name,
    models,
    keyRequired,
    description,
    baseUrl,
  }: {
    name: string;
    models: string[];
    keyRequired: boolean;
    description?: string;
    baseUrl?: string;
  }) => (
    <div className="hud-panel my-4 p-5 transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04]">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h4 className="font-display text-lg font-semibold text-ink-50">{name}</h4>
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
            keyRequired
              ? "border-ember-400/30 bg-ember-400/10 text-ember-200"
              : "border-signal-400/30 bg-signal-400/10 text-signal-300"
          }`}
        >
          {keyRequired ? "API Key Required" : "No Key Required"}
        </span>
      </div>
      {description && <p className="mb-3 text-sm text-ink-300">{description}</p>}
      {baseUrl && (
        <p className="mb-3 rounded border border-arc-400/15 bg-abyss/60 px-2 py-1 font-mono text-xs text-ink-400">
          {baseUrl}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {models.map((model) => (
          <span
            key={model}
            className="rounded border border-arc-400/15 bg-abyss/60 px-2 py-0.5 font-mono text-[11px] text-ink-300"
          >
            {model}
          </span>
        ))}
      </div>
    </div>
  ),

  ModeCard: ({
    title,
    description,
    scenarios,
    icon,
    color,
  }: {
    title: string;
    description: string;
    scenarios?: string[];
    icon: React.ReactNode;
    color: "arc" | "gold" | "signal";
  }) => {
    const colors = {
      arc: "border-arc-400/30 bg-arc-400/10 text-arc-200",
      gold: "border-gold-400/30 bg-gold-400/10 text-gold-200",
      signal: "border-signal-400/30 bg-signal-400/10 text-signal-300",
    };
    const config = colors[color] ?? colors.arc;
    return (
      <div className="hud-panel my-4 p-5 transition-all hover:border-arc-400/40 hover:bg-arc-400/[0.04]">
        <div className="mb-3 flex items-start gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${config}`}
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-display text-lg font-semibold text-ink-50">{title}</h4>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-300">{description}</p>
          </div>
        </div>
        {scenarios && scenarios.length > 0 && (
          <div className="border-t border-arc-400/10 pt-3">
            <p className="hud-label mb-2">Scenarios</p>
            <div className="flex flex-wrap gap-1.5">
              {scenarios.map((s) => (
                <span
                  key={s}
                  className="rounded border border-arc-400/15 bg-abyss/60 px-2 py-0.5 font-mono text-[11px] text-ink-300"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  },

  LevelCard: ({
    label,
    hint,
    description,
  }: {
    label: string;
    hint: string;
    description: string;
  }) => (
    <div className="hud-panel my-4 p-5 transition-all hover:border-gold-400/40 hover:bg-gold-400/[0.04]">
      <div className="mb-3 flex items-baseline gap-2">
        <span className="font-display text-xl font-bold text-gold-300">{label}</span>
        <span className="font-mono text-[11px] text-ink-400">{hint}</span>
      </div>
      <p className="text-[14px] leading-relaxed text-ink-300">{description}</p>
    </div>
  ),

  NextSteps: ({ children }: { children: React.ReactNode }) => (
    <div className="my-8 grid gap-4 sm:grid-cols-2">{children}</div>
  ),

  NextStep: ({
    href,
    title,
    description,
  }: {
    href: string;
    title: string;
    description: string;
  }) => (
    <Link
      href={href}
      className="hud-btn-ghost px-4 py-3 text-left transition-colors hover:bg-arc-400/05"
    >
      <h4 className="mb-1 font-display text-lg font-semibold text-ink-50">{title}</h4>
      <p className="text-sm text-ink-300">{description}</p>
    </Link>
  ),
};

