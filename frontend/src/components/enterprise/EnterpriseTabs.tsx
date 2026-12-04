import React from 'react';
import clsx from 'clsx';

export interface TabItem {
  key: string;
  label: string;
  icon?: React.ElementType;
  badge?: number | string;
  badgeVariant?: 'neutral' | 'success' | 'warning' | 'danger';
}

interface EnterpriseTabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (key: string) => void;
  className?: string;
}

export const EnterpriseTabs: React.FC<EnterpriseTabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className,
}) => {
  return (
    <div className={clsx('border-b border-[#DCE3EA] bg-white px-2 flex gap-1 overflow-x-auto select-none', className)}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.key;

        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={clsx(
              'flex items-center gap-2 px-3 py-2 text-xs font-medium transition-all relative border-b-2 -mb-px',
              isActive
                ? 'border-[#174A7E] text-[#174A7E] font-semibold bg-[#F0F6FC]/50'
                : 'border-transparent text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC]'
            )}
          >
            {Icon && <Icon size={14} className={clsx(isActive ? 'text-[#174A7E]' : 'text-[#94A3B8]')} />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={clsx(
                  'px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums',
                  isActive
                    ? 'bg-[#174A7E] text-white'
                    : 'bg-[#EDF2F7] text-[#475569]'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
