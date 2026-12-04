import React from 'react';
import clsx from 'clsx';

interface QualityScoreGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
  label?: string;
  className?: string;
  animated?: boolean;
}

function getScoreColor(score: number): string {
  if (score >= 90) return '#16834A'; // Success green
  if (score >= 75) return '#174A7E'; // Enterprise Blue
  if (score >= 60) return '#D97706'; // Warning Amber
  return '#DC2626'; // Critical Red
}

function getScoreLabel(score: number): string {
  if (score >= 90) return 'Grade A (Optimal)';
  if (score >= 75) return 'Grade B (Acceptable)';
  if (score >= 60) return 'Grade C (Review Required)';
  return 'Grade D (Non-Compliant)';
}

const sizeConfig = {
  sm: { size: 76, stroke: 6, fontSize: 'text-base', labelSize: 'text-[10px]' },
  md: { size: 110, stroke: 8, fontSize: 'text-xl', labelSize: 'text-xs' },
  lg: { size: 150, stroke: 10, fontSize: 'text-3xl', labelSize: 'text-xs' },
  xl: { size: 180, stroke: 12, fontSize: 'text-4xl', labelSize: 'text-sm' },
};

export const QualityScoreGauge: React.FC<QualityScoreGaugeProps> = ({
  score,
  size = 'md',
  showLabel = true,
  label,
  className,
}) => {
  const config = sizeConfig[size];
  const color = getScoreColor(score);
  const scoreLabel = getScoreLabel(score);
  const radius = (config.size - config.stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcRatio = 0.75;
  const dasharray = circumference * arcRatio;
  const offset = dasharray - (Math.min(100, Math.max(0, score)) / 100) * dasharray;

  const cx = config.size / 2;
  const cy = config.size / 2;

  return (
    <div className={clsx('flex flex-col items-center gap-1 select-none', className)}>
      <div className="relative" style={{ width: config.size, height: config.size }}>
        <svg
          width={config.size}
          height={config.size}
          viewBox={`0 0 ${config.size} ${config.size}`}
          style={{ transform: 'rotate(135deg)' }}
        >
          {/* Background track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#EDF2F7"
            strokeWidth={config.stroke}
            strokeDasharray={`${dasharray} ${circumference - dasharray}`}
            strokeLinecap="round"
          />
          {/* Score arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={config.stroke}
            strokeDasharray={`${dasharray - offset} ${circumference - (dasharray - offset)}`}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dasharray 0.5s ease',
            }}
          />
        </svg>
        {/* Score text overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={clsx('font-bold tabular-nums leading-none', config.fontSize)}
            style={{ color }}
          >
            {Math.round(score)}
          </span>
          <span className="text-[10px] text-[#64748B] font-semibold mt-0.5">/ 100</span>
        </div>
      </div>
      {showLabel && (
        <span className={clsx('font-semibold text-[#1E293B]', config.labelSize)}>
          {label ?? scoreLabel}
        </span>
      )}
    </div>
  );
};

export const MiniScoreBadge: React.FC<{ score: number; className?: string }> = ({ score, className }) => {
  const color = getScoreColor(score);
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 font-bold font-mono text-[11px] px-1.5 py-0.5 rounded-[3px] border',
        className
      )}
      style={{
        color,
        borderColor: `${color}40`,
        backgroundColor: `${color}10`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      {Math.round(score)}%
    </span>
  );
};
