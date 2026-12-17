import type { CSSProperties } from "react";

interface ArcReactorProps {
  size?: number;
  className?: string;
}

/** Decorative arc-reactor mark used in the shell, setup hero and empty states. */
export function ArcReactor({ size = 120, className = "" }: ArcReactorProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`text-arc-400 ${className}`}
      aria-hidden="true"
    >
      {/* Outer halo */}
      <circle
        cx="100"
        cy="100"
        r="96"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1"
      />
      <circle
        cx="100"
        cy="100"
        r="90"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="0.75"
        strokeDasharray="2 7"
      />

      {/* Slow rotating segmented rings */}
      <g className="reactor-spin-slow">
        <circle
          cx="100"
          cy="100"
          r="84"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.6"
          strokeDasharray="44 16 6 16"
          strokeLinecap="round"
        />
        <circle
          cx="100"
          cy="100"
          r="77"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="4"
          strokeDasharray="1.5 10"
        />
      </g>

      {/* Counter-rotating gold + cyan rings */}
      <g className="reactor-spin-rev">
        <circle
          cx="100"
          cy="100"
          r="68"
          fill="none"
          stroke="#ffb53a"
          strokeOpacity="0.62"
          strokeWidth="1.4"
          strokeDasharray="18 9 4 9"
          strokeLinecap="round"
        />
        <circle
          cx="100"
          cy="100"
          r="60"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.5"
          strokeWidth="1"
          strokeDasharray="58 12"
        />
      </g>

      {/* Inner housing + coil notches */}
      <circle
        cx="100"
        cy="100"
        r="50"
        fill="rgba(46,215,255,0.05)"
        stroke="currentColor"
        strokeOpacity="0.38"
        strokeWidth="1"
      />
      <g stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round">
        <line x1="100" y1="52" x2="100" y2="66" />
        <line x1="100" y1="134" x2="100" y2="148" />
        <line x1="52" y1="100" x2="66" y2="100" />
        <line x1="134" y1="100" x2="148" y2="100" />
        <line x1="66" y1="66" x2="75" y2="75" />
        <line x1="125" y1="125" x2="134" y2="134" />
        <line x1="134" y1="66" x2="125" y2="75" />
        <line x1="75" y1="125" x2="66" y2="134" />
      </g>

      {/* Core */}
      <g className="reactor-glow-pulse">
        <circle cx="100" cy="100" r="36" fill="rgba(46,215,255,0.12)" />
      </g>
      <circle cx="100" cy="100" r="25" fill="rgba(170,245,255,0.28)" />
      <circle cx="100" cy="100" r="17" fill="#bff8ff" className="reactor-core" />
      <circle cx="100" cy="100" r="7" fill="#ffffff" opacity="0.95" />
    </svg>
  );
}
