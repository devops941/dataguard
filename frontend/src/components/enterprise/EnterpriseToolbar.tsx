import React, { useState } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  Download,
  SlidersHorizontal,
  ChevronDown,
  FileSpreadsheet,
  FileCode,
  FileText,
} from 'lucide-react';
import clsx from 'clsx';

export interface FilterOption {
  key: string;
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (val: string) => void;
}

interface EnterpriseToolbarProps {
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  filters?: FilterOption[];
  dateRange?: string;
  onDateRangeChange?: (range: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onExport?: (format: 'csv' | 'xlsx' | 'json') => void;
  density?: 'compact' | 'comfortable';
  onDensityChange?: (d: 'compact' | 'comfortable') => void;
  customControls?: React.ReactNode;
}

export const EnterpriseToolbar: React.FC<EnterpriseToolbarProps> = ({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Filter records by keyword, ID or status...',
  filters,
  dateRange,
  onDateRangeChange,
  onRefresh,
  isRefreshing = false,
  onExport,
  density,
  onDensityChange,
  customControls,
}) => {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="bg-white border border-[#DCE3EA] rounded-[3px] p-2.5 mb-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 shadow-erp-sm">
      {/* Search and filters */}
      <div className="flex items-center gap-2 flex-1 flex-wrap">
        {onSearchChange && (
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] w-3.5 h-3.5" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="erp-input w-full pl-8 pr-3 text-xs"
            />
          </div>
        )}

        {/* Dropdown Filters */}
        {filters?.map((f) => (
          <div key={f.key} className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">{f.label}:</span>
            <select
              value={f.value}
              onChange={(e) => f.onChange(e.target.value)}
              className="erp-select text-xs py-1"
            >
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}

        {/* Date Range Selector if requested */}
        {onDateRangeChange && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Period:</span>
            <select
              value={dateRange || 'last_30_days'}
              onChange={(e) => onDateRangeChange(e.target.value)}
              className="erp-select text-xs py-1"
            >
              <option value="today">Today</option>
              <option value="last_7_days">Last 7 Days</option>
              <option value="last_30_days">Last 30 Days</option>
              <option value="quarter_to_date">Quarter to Date</option>
              <option value="year_to_date">Year to Date (2026)</option>
              <option value="all_time">All Available Cycles</option>
            </select>
          </div>
        )}

        {customControls}
      </div>

      {/* Right side operational actions */}
      <div className="flex items-center gap-1.5 ml-auto flex-shrink-0">
        {onDensityChange && (
          <button
            onClick={() => onDensityChange(density === 'compact' ? 'comfortable' : 'compact')}
            className="erp-btn-icon"
            title={`Toggle row density: Currently ${density || 'compact'}`}
          >
            <SlidersHorizontal size={14} />
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="erp-btn-icon"
            title="Refresh ERP Data"
          >
            <RefreshCw size={14} className={clsx(isRefreshing && 'animate-spin text-[#174A7E]')} />
          </button>
        )}

        {onExport && (
          <div className="relative">
            <button
              onClick={() => setExportOpen(!exportOpen)}
              className="erp-btn-secondary"
            >
              <Download size={13} className="text-[#64748B]" />
              <span>Export</span>
              <ChevronDown size={12} className="text-[#94A3B8]" />
            </button>

            {exportOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-[#DCE3EA] rounded-[3px] shadow-erp-lg py-1 z-30">
                  <div className="px-3 py-1.5 border-b border-[#EDF2F7] text-[10px] font-semibold text-[#64748B] uppercase tracking-wider">
                    Export Dataset Report
                  </div>
                  <button
                    onClick={() => {
                      onExport('csv');
                      setExportOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#1E293B] hover:bg-[#F0F6FC] transition-colors text-left"
                  >
                    <FileText size={13} className="text-[#0F766E]" />
                    <span>Comma-Separated (CSV)</span>
                  </button>
                  <button
                    onClick={() => {
                      onExport('xlsx');
                      setExportOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#1E293B] hover:bg-[#F0F6FC] transition-colors text-left"
                  >
                    <FileSpreadsheet size={13} className="text-[#16834A]" />
                    <span>Microsoft Excel (.xlsx)</span>
                  </button>
                  <button
                    onClick={() => {
                      onExport('json');
                      setExportOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#1E293B] hover:bg-[#F0F6FC] transition-colors text-left"
                  >
                    <FileCode size={13} className="text-[#2563EB]" />
                    <span>Structured JSON</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
