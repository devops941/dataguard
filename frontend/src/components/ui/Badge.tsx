import React from 'react';
import clsx from 'clsx';

export type BadgeVariant = 'success' | 'warning' | 'critical' | 'info' | 'neutral' | 'purple' | 'teal';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-[#16834A] border border-[#16834A]/30',
  warning: 'bg-amber-50 text-[#D97706] border border-[#D97706]/30',
  critical: 'bg-rose-50 text-[#DC2626] border border-[#DC2626]/30',
  info: 'bg-blue-50 text-[#2563EB] border border-[#2563EB]/30',
  neutral: 'bg-slate-100 text-[#475569] border border-[#CBD5E1]',
  purple: 'bg-purple-50 text-[#7C3AED] border border-[#7C3AED]/30',
  teal: 'bg-teal-50 text-[#0F766E] border border-[#0F766E]/30',
};

const dotColors: Record<BadgeVariant, string> = {
  success: 'bg-[#16834A]',
  warning: 'bg-[#D97706]',
  critical: 'bg-[#DC2626]',
  info: 'bg-[#2563EB]',
  neutral: 'bg-[#94A3B8]',
  purple: 'bg-[#7C3AED]',
  teal: 'bg-[#0F766E]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  className,
  size = 'sm',
  dot = false,
}) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-[3px] uppercase tracking-wider',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        variantClasses[variant],
        className
      )}
    >
      {dot && <span className={clsx('w-1.5 h-1.5 rounded-full mr-1.5 flex-shrink-0', dotColors[variant])} />}
      {children}
    </span>
  );
};

export function getStatusBadgeVariant(status: string): BadgeVariant {
  switch ((status || '').toLowerCase()) {
    case 'analyzed':
    case 'completed':
    case 'ready':
    case 'profiled':
    case 'valid':
      return 'success';
    case 'processing':
    case 'profiling':
    case 'analyzing':
    case 'running':
    case 'generating':
      return 'info';
    case 'pending':
    case 'uploaded':
      return 'neutral';
    case 'warning':
      return 'warning';
    case 'error':
    case 'failed':
    case 'critical':
      return 'critical';
    default:
      return 'neutral';
  }
}

export function getSeverityBadgeVariant(severity: string): BadgeVariant {
  switch ((severity || '').toLowerCase()) {
    case 'critical':
      return 'critical';
    case 'warning':
      return 'warning';
    case 'info':
      return 'info';
    default:
      return 'neutral';
  }
}
