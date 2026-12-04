import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import clsx from 'clsx';

interface EnterpriseMetricPanelProps {
  label: string;
  value: string | number;
  subValue?: string;
  change?: number;
  changePeriod?: string;
  code?: string;
  icon?: React.ElementType;
  status?: 'normal' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}

export const EnterpriseMetricPanel: React.FC<EnterpriseMetricPanelProps> = ({
  label,
  value,
  subValue,
  change,
  changePeriod = 'vs prior cycle',
  code,
  icon: Icon,
  status = 'normal',
  onClick,
}) => {
  const borderHighlight = {
    normal: 'border-l-[#174A7E]',
    success: 'border-l-[#16834A]',
    warning: 'border-l-[#D97706]',
    danger: 'border-l-[#DC2626]',
    info: 'border-l-[#2563EB]',
  }[status];

  return (
    <div
      onClick={onClick}
      className={clsx(
        'bg-white border border-[#DCE3EA] rounded-[3px] p-3 shadow-erp-sm transition-all',
        'border-l-4',
        borderHighlight,
        onClick && 'cursor-pointer hover:border-[#174A7E] hover:shadow-erp'
      )}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5">
          {code && (
            <span className="text-[10px] font-mono font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#475569] rounded border border-[#DCE3EA]">
              {code}
            </span>
          )}
          <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">{label}</span>
        </div>
        {Icon && <Icon size={14} className="text-[#94A3B8]" />}
      </div>

      <div className="flex items-baseline justify-between mt-1">
        <div className="text-xl font-bold text-[#1E293B] tabular-nums tracking-tight">{value}</div>
        {subValue && <span className="text-xs text-[#64748B] tabular-nums">{subValue}</span>}
      </div>

      {change !== undefined && (
        <div className="flex items-center gap-1.5 mt-2 pt-1.5 border-t border-[#EDF2F7] text-[11px]">
          {change > 0 ? (
            <span className="inline-flex items-center text-[#16834A] font-semibold">
              <ArrowUpRight size={12} className="mr-0.5" />+{change}%
            </span>
          ) : change < 0 ? (
            <span className="inline-flex items-center text-[#DC2626] font-semibold">
              <ArrowDownRight size={12} className="mr-0.5" />
              {change}%
            </span>
          ) : (
            <span className="inline-flex items-center text-[#64748B] font-semibold">
              <Minus size={12} className="mr-0.5" />
              0.0%
            </span>
          )}
          <span className="text-[#94A3B8]">{changePeriod}</span>
        </div>
      )}
    </div>
  );
};
