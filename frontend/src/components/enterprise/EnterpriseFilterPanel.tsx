import React from 'react';
import { Filter, X, RotateCcw } from 'lucide-react';
import clsx from 'clsx';

interface FilterField {
  id: string;
  label: string;
  type: 'select' | 'text' | 'range' | 'date';
  value: any;
  options?: { label: string; value: string }[];
  placeholder?: string;
}

interface EnterpriseFilterPanelProps {
  fields: FilterField[];
  onFilterChange: (id: string, value: any) => void;
  onReset: () => void;
  onApply?: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const EnterpriseFilterPanel: React.FC<EnterpriseFilterPanelProps> = ({
  fields,
  onFilterChange,
  onReset,
  onApply,
  isOpen,
  onToggle,
}) => {
  if (!isOpen) return null;

  return (
    <div className="bg-[#FAFCFE] border border-[#DCE3EA] rounded-[3px] p-3 mb-3 shadow-erp-sm">
      <div className="flex items-center justify-between pb-2 border-b border-[#EDF2F7] mb-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E293B] uppercase tracking-wider">
          <Filter size={13} className="text-[#174A7E]" />
          <span>Advanced Dataset Filters & Parameters</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#DC2626] font-medium transition-colors"
          >
            <RotateCcw size={11} />
            <span>Reset Filters</span>
          </button>
          <button onClick={onToggle} className="text-[#94A3B8] hover:text-[#475569]">
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {fields.map((field) => (
          <div key={field.id}>
            <label className="erp-label">{field.label}</label>
            {field.type === 'select' && (
              <select
                value={field.value}
                onChange={(e) => onFilterChange(field.id, e.target.value)}
                className="erp-select w-full"
              >
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            {field.type === 'text' && (
              <input
                type="text"
                value={field.value}
                onChange={(e) => onFilterChange(field.id, e.target.value)}
                placeholder={field.placeholder || `Enter ${field.label}...`}
                className="erp-input w-full"
              />
            )}
          </div>
        ))}
      </div>

      {onApply && (
        <div className="flex justify-end gap-2 mt-3 pt-2 border-t border-[#EDF2F7]">
          <button onClick={onReset} className="erp-btn-secondary">
            Clear
          </button>
          <button onClick={onApply} className="erp-btn-primary">
            Apply Filters
          </button>
        </div>
      )}
    </div>
  );
};
