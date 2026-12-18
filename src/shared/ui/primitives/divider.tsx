"use client";

interface DividerProps {
  className?: string;
  orientation?: "horizontal" | "vertical";
}

export function Divider({ className = "", orientation = "horizontal" }: DividerProps) {
  const baseClasses = " shrink-0";

  if (orientation === "vertical") {
    return (
      <div
        className={`h-full w-px bg-gradient-to-b from-transparent via-slate-300/50 to-transparent ${className}`}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className={`h-px w-full bg-gradient-to-r from-transparent via-slate-300/50 to-transparent ${className}`}
      aria-hidden="true"
    />
  );
}