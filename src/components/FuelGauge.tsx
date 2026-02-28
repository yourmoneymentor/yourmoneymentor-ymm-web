import React from "react";

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function FuelGauge({
  score,
  min = 300,
  max = 850,
  label,
}: {
  score: number;
  min?: number;
  max?: number;
  label?: string;
}) {
  const t = (clamp(score, min, max) - min) / (max - min);
  // Gauge arc from -120deg .. +120deg
  const angle = lerp(-120, 120, t);

  const needleLen = 44;
  const cx = 60;
  const cy = 60;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const nx = cx + needleLen * Math.cos(rad(angle - 90));
  const ny = cy + needleLen * Math.sin(rad(angle - 90));

  // arc path (semi-ish)
  const arcR = 48;
  const startA = -120;
  const endA = 120;
  const sx = cx + arcR * Math.cos(rad(startA - 90));
  const sy = cy + arcR * Math.sin(rad(startA - 90));
  const ex = cx + arcR * Math.cos(rad(endA - 90));
  const ey = cy + arcR * Math.sin(rad(endA - 90));
  const largeArc = 1;

  const arcPath = `M ${sx} ${sy} A ${arcR} ${arcR} 0 ${largeArc} 1 ${ex} ${ey}`;

  return (
    <div className="flex items-center gap-4">
      <svg width="120" height="90" viewBox="0 0 120 90" aria-label={label ?? "Score gauge"}>
        {/* background arc */}
        <path d={arcPath} fill="none" stroke="var(--ymm-border)" strokeWidth="10" strokeLinecap="round" />

        {/* accent arc (up to t) */}
        <path
          d={arcPath}
          fill="none"
          stroke="var(--ymm-primary)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="200"
          strokeDashoffset={200 - 200 * t}
        />

        {/* needle */}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--ymm-text)" strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="6" fill="var(--ymm-text)" />
      </svg>

      <div>
        <div className="text-xs text-[var(--ymm-text-muted)]">Score</div>
        <div className="text-4xl font-semibold tracking-tight leading-none">{score}</div>
        <div className="mt-1 text-xs text-[var(--ymm-text-muted)]">
          {min}–{max}
        </div>
      </div>
    </div>
  );
}
