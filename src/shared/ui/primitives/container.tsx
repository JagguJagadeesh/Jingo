"use client";

import type { ReactNode } from "react";

interface ContainerProps {
  children: ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

export function Container({
  children,
  className = "",
  maxWidth = "xl",
}: ContainerProps) {
  const maxWidthClasses = {
    sm: "max-w-screen-sm",
    md: "max-w-screen-md",
    lg: "max-w-screen-lg",
    xl: "max-w-5xl",
    "2xl": "max-w-6xl",
    full: "max-w-full",
  };

  return (
    <div
      className={`mx-auto w-full ${maxWidthClasses[maxWidth]} px-5 sm:px-8 ${className}`}
    >
      {children}
    </div>
  );
}