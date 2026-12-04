import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import clsx from 'clsx';

export interface ToastNotification {
  id: string;
  type: 'success' | 'warning' | 'danger' | 'info';
  title: string;
  message?: string;
  timestamp?: string;
}

export const EnterpriseNotificationItem: React.FC<{
  notification: ToastNotification;
  onDismiss?: (id: string) => void;
}> = ({ notification, onDismiss }) => {
  const Icon = {
    success: CheckCircle2,
    warning: AlertTriangle,
    danger: AlertCircle,
    info: Info,
  }[notification.type];

  const borderClass = {
    success: 'border-l-[#16834A] text-[#16834A]',
    warning: 'border-l-[#D97706] text-[#D97706]',
    danger: 'border-l-[#DC2626] text-[#DC2626]',
    info: 'border-l-[#2563EB] text-[#2563EB]',
  }[notification.type];

  return (
    <div
      className={clsx(
        'bg-white border border-[#DCE3EA] rounded-[3px] p-2.5 shadow-erp-md border-l-4 flex items-start gap-2.5 transition-all text-xs',
        borderClass
      )}
    >
      <Icon size={16} className="flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-[#1E293B] truncate">{notification.title}</p>
          {notification.timestamp && (
            <span className="text-[10px] text-[#94A3B8] flex-shrink-0">{notification.timestamp}</span>
          )}
        </div>
        {notification.message && (
          <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">{notification.message}</p>
        )}
      </div>
      {onDismiss && (
        <button
          onClick={() => onDismiss(notification.id)}
          className="text-[#94A3B8] hover:text-[#475569] p-0.5 rounded"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
};
