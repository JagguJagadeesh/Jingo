interface SkillBarProps {
  label: string;
  value: number;
  max?: number;
}

export function SkillBar({ label, value, max = 5 }: SkillBarProps) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="hud-label text-[10px] tracking-[0.18em] text-ink-300">{label}</span>
        <span className="font-mono text-xs font-medium tabular-nums text-arc-700">
          {Number.isInteger(value) ? value : value.toFixed(1)}
          <span className="font-normal text-ink-400"> / {max}</span>
        </span>
      </div>
      <div className="relative h-1.5 overflow-hidden rounded-full border border-arc-400/10 bg-arc-400/[0.06]">
        <div
          className="h-full origin-left rounded-full bg-gradient-to-r from-arc-600 via-arc-400 to-arc-200 shadow-[0_0_12px_rgba(6,182,212,0.65)] animate-bar-grow"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
