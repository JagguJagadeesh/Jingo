import type { CSSProperties } from "react";

interface RadialGaugeProps {
  value: number;
  max?: number;
  display: string;
  label: string;
  sublabel?: string;
  size?: number;
  tone?: "arc" | "gold" | "ember";
  className?: string;
}

const toneClasses: Record<NonNullable<RadialGaugeProps["tone"]>, string> = {
  arc: "text-arc-400",
  gold: "text-gold-400",
  ember: "text-ember-400",
};

/** Circular progress gauge with a glowing arc and centered readout. */
export function RadialGauge({
  value,
  max = 5,
  display,
  label,
  sublabel,
  size = 136,
  tone = "arc",
  className = "",
}: RadialGaugeProps) {
  const stroke = 7;
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(max, value));
  const ratio = max > 0 ? clamped / max : 0;
  const dashTo = circumference * (1 - ratio);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${toneClasses[tone]} ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth="1"
        />
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="2 6"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeWidth={stroke}
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          className="gauge-arc gauge-arc-glow"
          style={
            {
              "--dash-from": circumference,
              "--dash-to": dashTo,
              strokeDashoffset: dashTo,
            } as CSSProperties
          }
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <span className="font-display text-2xl font-bold leading-none text-ink-50 text-glow-arc">
          {display}
        </span>
        <span className="hud-label mt-1.5 text-[9px] tracking-[0.16em] text-ink-300">{label}</span>
        {sublabel ? <span className="mt-0.5 text-[11px] text-ink-400">{sublabel}</span> : null}
      </div>
    </div>
  );
}
