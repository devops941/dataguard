import React from 'react';
import clsx from 'clsx';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingMap = {
  none: '',
  sm: 'p-2.5',
  md: 'p-4',
  lg: 'p-5',
};

// ERP Enterprise Panel Container (replaces obsolete glassmorphic card)
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className,
  onClick,
  hover = false,
  padding = 'md',
}) => {
  return (
    <div
      onClick={onClick}
      className={clsx(
        'bg-white border border-[#DCE3EA] rounded-[3px] shadow-erp-sm text-[#1E293B]',
        paddingMap[padding],
        hover && 'transition-all duration-150 hover:border-[#174A7E] hover:shadow-erp cursor-pointer',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
};
