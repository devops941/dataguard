import React from 'react';
import { BreadcrumbNavigation } from './BreadcrumbNavigation';
import { EnterpriseStatusBadge, EnterpriseBadgeType } from './EnterpriseStatusBadge';

interface HeaderAction {
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'teal' | 'danger';
  disabled?: boolean;
}

interface EnterprisePageHeaderProps {
  title: string;
  description?: string;
  badgeText?: string;
  badgeVariant?: EnterpriseBadgeType;
  primaryAction?: HeaderAction;
  secondaryActions?: HeaderAction[];
  children?: React.ReactNode;
}

export const EnterprisePageHeader: React.FC<EnterprisePageHeaderProps> = ({
  title,
  description,
  badgeText,
  badgeVariant,
  primaryAction,
  secondaryActions,
  children,
}) => {
  return (
    <div className="bg-white border-b border-[#DCE3EA] px-6 py-3.5 mb-4">
      {/* Top breadcrumb row */}
      <div className="mb-2">
        <BreadcrumbNavigation />
      </div>

      {/* Main title and actions row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-bold text-[#1E293B] tracking-tight">{title}</h1>
              {badgeText && (
                <EnterpriseStatusBadge
                  label={badgeText}
                  variant={badgeVariant || 'neutral'}
                  size="sm"
                />
              )}
            </div>
            {description && <p className="text-xs text-[#64748B] mt-0.5">{description}</p>}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {children}

          {secondaryActions?.map((action, idx) => {
            const Icon = action.icon;
            return (
              <button
                key={idx}
                onClick={action.onClick}
                disabled={action.disabled}
                className="erp-btn-secondary"
              >
                {Icon && <Icon size={14} className="text-[#64748B]" />}
                <span>{action.label}</span>
              </button>
            );
          })}

          {primaryAction && (
            <button
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
              className={
                primaryAction.variant === 'teal'
                  ? 'erp-btn-teal'
                  : primaryAction.variant === 'secondary'
                  ? 'erp-btn-secondary'
                  : 'erp-btn-primary'
              }
            >
              {primaryAction.icon && <primaryAction.icon size={14} />}
              <span>{primaryAction.label}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
