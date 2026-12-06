import React from 'react';

interface ScoreGaugeProps {
  score: number;
  max?: number;
  label: string;
  statusText: string;
  size?: number;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  max = 100,
  label,
  statusText,
  size = 136,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round((score / max) * 100)));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const strokeColor =
    pct >= 75 ? '#16A34A' : pct >= 52 ? '#D97706' : '#DC2626';

  const statusTextColor =
    pct >= 75 ? 'text-emerald-700' : pct >= 52 ? 'text-amber-700' : 'text-red-700';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {score}
          </span>
          <span className="text-xs text-slate-500 tabular-nums">of {max}</span>
        </div>
      </div>
      <div className="mt-2.5 text-center">
        <div className="text-sm font-semibold text-slate-900">{label}</div>
        <div className={`text-xs font-medium mt-0.5 ${statusTextColor}`}>
          {statusText}
        </div>
      </div>
    </div>
  );
};
