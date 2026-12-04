import React from 'react';
import clsx from 'clsx';
import { Save, X } from 'lucide-react';

interface EnterpriseFormProps {
  title?: string;
  subtitle?: string;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const EnterpriseForm: React.FC<EnterpriseFormProps> = ({
  title,
  subtitle,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = 'Save Record',
  cancelLabel = 'Cancel',
  children,
  actions,
  className,
}) => {
  return (
    <form onSubmit={onSubmit} className={clsx('erp-card', className)}>
      {(title || subtitle) && (
        <div className="erp-card-header">
          <div>
            {title && <h3 className="text-sm font-bold text-[#1E293B]">{title}</h3>}
            {subtitle && <p className="text-[11px] text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
        </div>
      )}

      <div className="erp-card-body p-4 space-y-4">{children}</div>

      <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#DCE3EA] flex items-center justify-end gap-2">
        {actions}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="erp-btn-secondary"
          >
            <X size={13} />
            <span>{cancelLabel}</span>
          </button>
        )}
        <button type="submit" disabled={isSubmitting} className="erp-btn-primary">
          <Save size={13} />
          <span>{isSubmitting ? 'Saving...' : submitLabel}</span>
        </button>
      </div>
    </form>
  );
};

export const EnterpriseFieldGroup: React.FC<{
  title: string;
  description?: string;
  columns?: 1 | 2 | 3;
  children: React.ReactNode;
}> = ({ title, description, columns = 2, children }) => {
  return (
    <div className="border border-[#DCE3EA] rounded-[3px] p-3.5 bg-white mb-3">
      <div className="mb-3 pb-2 border-b border-[#EDF2F7]">
        <h4 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">{title}</h4>
        {description && <p className="text-[11px] text-[#64748B] mt-0.5">{description}</p>}
      </div>
      <div
        className={clsx(
          'grid gap-3',
          columns === 1 && 'grid-cols-1',
          columns === 2 && 'grid-cols-1 md:grid-cols-2',
          columns === 3 && 'grid-cols-1 md:grid-cols-3'
        )}
      >
        {children}
      </div>
    </div>
  );
};
