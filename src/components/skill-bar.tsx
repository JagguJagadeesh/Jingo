interface SkillBarProps {
  label: string;
  value: number;
  max?: number;
}

export function SkillBar({ label, value, max = 5 }: SkillBarProps) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-ink-600">{label}</span>
        <span className="font-medium tabular-nums text-ink-900">
          {Number.isInteger(value) ? value : value.toFixed(1)}
          <span className="font-normal text-ink-400"> / {max}</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-cream-200">
        <div
          className="h-full rounded-full bg-teal-700 transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
