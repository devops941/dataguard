import React from 'react';
import clsx from 'clsx';

export type EnterpriseBadgeType = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'teal';

interface EnterpriseStatusBadgeProps {
  status?: string;
  variant?: EnterpriseBadgeType;
  label?: string;
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

export const EnterpriseStatusBadge: React.FC<EnterpriseStatusBadgeProps> = ({
  status,
  variant,
  label,
  size = 'sm',
  dot = true,
  className,
}) => {
  // Infer variant from status if not provided
  const resolvedVariant: EnterpriseBadgeType = variant || (() => {
    const s = (status || '').toLowerCase();
    if (['active', 'completed', 'valid', 'passed', 'healthy', 'ready', 'analyzed', 'profiled', 'success'].includes(s)) {
      return 'success';
    }
    if (['warning', 'pending', 'review', 'in_progress', 'profiling', 'running'].includes(s)) {
      return 'warning';
    }
    if (['critical', 'danger', 'error', 'failed', 'invalid', 'high'].includes(s)) {
      return 'danger';
    }
    if (['info', 'processing', 'scheduled', 'uploaded'].includes(s)) {
      return 'info';
    }
    if (['rule', 'staged', 'verified'].includes(s)) {
      return 'teal';
    }
    return 'neutral';
  })();

  const text = label || status || 'Unknown';

  const variantStyles: Record<EnterpriseBadgeType, { bg: string; text: string; border: string; dot: string }> = {
    success: {
      bg: 'bg-emerald-50',
      text: 'text-[#16834A]',
      border: 'border-[#16834A]/30',
      dot: 'bg-[#16834A]',
    },
    warning: {
      bg: 'bg-amber-50',
      text: 'text-[#D97706]',
      border: 'border-[#D97706]/30',
      dot: 'bg-[#D97706]',
    },
    danger: {
      bg: 'bg-rose-50',
      text: 'text-[#DC2626]',
      border: 'border-[#DC2626]/30',
      dot: 'bg-[#DC2626]',
    },
    info: {
      bg: 'bg-blue-50',
      text: 'text-[#2563EB]',
      border: 'border-[#2563EB]/30',
      dot: 'bg-[#2563EB]',
    },
    teal: {
      bg: 'bg-teal-50',
      text: 'text-[#0F766E]',
      border: 'border-[#0F766E]/30',
      dot: 'bg-[#0F766E]',
    },
    neutral: {
      bg: 'bg-slate-100',
      text: 'text-[#64748B]',
      border: 'border-[#CBD5E1]',
      dot: 'bg-[#94A3B8]',
    },
  };

  const style = variantStyles[resolvedVariant];

  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded border uppercase tracking-wider',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        style.bg,
        style.text,
        style.border,
        className
      )}
    >
      {dot && (
        <span
          className={clsx('rounded-full mr-1.5 flex-shrink-0', size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2', style.dot)}
        />
      )}
      {text}
    </span>
  );
};
