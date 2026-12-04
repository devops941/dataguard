import React, { useEffect } from 'react';
import { X, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';

interface EnterpriseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ElementType;
}

export const EnterpriseModal: React.FC<EnterpriseModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
  icon: Icon,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
  }[size];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
        <div
          className={clsx(
            'relative transform overflow-hidden bg-white border border-[#DCE3EA] rounded-[4px] text-left shadow-erp-lg transition-all w-full my-8',
            sizeClasses
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 py-3.5 bg-[#FAFCFE] border-b border-[#DCE3EA] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {Icon && <Icon size={18} className="text-[#174A7E]" />}
              <div>
                <h3 className="text-sm font-bold text-[#1E293B] leading-tight">{title}</h3>
                {subtitle && <p className="text-[11px] text-[#64748B] mt-0.5">{subtitle}</p>}
              </div>
            </div>
            <button
              onClick={onClose}
              className="erp-btn-icon w-7 h-7 text-[#64748B] hover:text-[#DC2626]"
            >
              <X size={15} />
            </button>
          </div>

          {/* Body */}
          <div className="px-5 py-4 text-xs text-[#1E293B]">{children}</div>

          {/* Footer */}
          {footer && (
            <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#DCE3EA] flex items-center justify-end gap-2">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const EnterpriseConfirmDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
}) => {
  const Icon = variant === 'danger' ? AlertTriangle : variant === 'warning' ? AlertTriangle : Info;
  const iconColor = variant === 'danger' ? 'text-[#DC2626]' : variant === 'warning' ? 'text-[#D97706]' : 'text-[#2563EB]';

  return (
    <EnterpriseModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      icon={Icon}
      footer={
        <>
          <button onClick={onClose} disabled={isLoading} className="erp-btn-secondary">
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={
              variant === 'danger'
                ? 'px-3 py-1.5 bg-[#DC2626] text-white text-xs font-medium rounded-[3px] hover:bg-[#B91C1C]'
                : 'erp-btn-primary'
            }
          >
            {isLoading ? 'Processing...' : confirmText}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3 py-2">
        <Icon size={24} className={clsx(iconColor, 'flex-shrink-0')} />
        <p className="text-xs text-[#475569] leading-relaxed">{message}</p>
      </div>
    </EnterpriseModal>
  );
};
