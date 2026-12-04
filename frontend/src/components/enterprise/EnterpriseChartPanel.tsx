import React from 'react';
import { Download, Maximize2, MoreVertical } from 'lucide-react';
import clsx from 'clsx';

interface EnterpriseChartPanelProps {
  title: string;
  subtitle?: string;
  code?: string;
  height?: number;
  periodSelector?: React.ReactNode;
  onExport?: () => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const EnterpriseChartPanel: React.FC<EnterpriseChartPanelProps> = ({
  title,
  subtitle,
  code,
  periodSelector,
  onExport,
  headerActions,
  children,
  className,
}) => {
  return (
    <div className={clsx('erp-card overflow-hidden', className)}>
      {/* Header */}
      <div className="erp-card-header">
        <div className="flex items-center gap-2">
          {code && (
            <span className="text-[10px] font-mono font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#475569] rounded border border-[#DCE3EA]">
              {code}
            </span>
          )}
          <div>
            <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">{title}</h3>
            {subtitle && <p className="text-[11px] text-[#64748B]">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {periodSelector}
          {headerActions}

          {onExport && (
            <button
              onClick={onExport}
              className="erp-btn-icon w-6 h-6"
              title="Download Graphic Artifact"
            >
              <Download size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Chart Body */}
      <div className="erp-card-body p-3.5 bg-white">{children}</div>
    </div>
  );
};
