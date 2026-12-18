"use client";

import type { ReactNode } from "react";

interface SectionProps {
  children: ReactNode;
  className?: string;
  title?: string;
  spacing?: "sm" | "md" | "lg";
}

export function Section({
  children,
  className = "",
  title,
  spacing = "md",
}: SectionProps) {
  const spacingClasses = {
    sm: "space-y-3",
    md: "space-y-5",
    lg: "space-y-7",
  };

  return (
    <section className={spacingClasses[spacing]}>
      {title && (
        <h2 className="text-ink-50 text-xl font-semibold tracking-tight">
          {title}
        </h2>
      )}
      <div className={className}>{children}</div>
    </section>
  );
}