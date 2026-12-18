"use client";

import type { ReactNode } from "react";

interface FlexGroupProps {
  children: ReactNode;
  className?: string;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between" | "around" | "evenly";
  direction?: "row" | "column";
  gap?: string;
}

export function FlexGroup({
  children,
  className = "",
  align = "stretch",
  justify = "start",
  direction = "row",
  gap = "default",
}: FlexGroupProps) {
  const alignClasses = {
    start: "items-start",
    center: "items-center",
    end: "items-end",
    stretch: "items-stretch",
  };

  const justifyClasses = {
    start: "justify-start",
    center: "justify-center",
    end: "justify-end",
    between: "justify-between",
    around: "justify-around",
    evenly: "justify-evenly",
  };

  const gapClasses: Record<string, string> = {
    default: "gap-3",
    sm: "gap-2",
    md: "gap-3",
    lg: "gap-4",
  };

  return (
    <div
      className={`flex flex-${direction} ${alignClasses[align]} ${justifyClasses[justify]} ${gapClasses[gap]} ${className}`}
    >
      {children}
    </div>
  );
}