import React, { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Columns,
  Check,
  ChevronDown,
  Inbox,
  Loader2,
} from 'lucide-react';
import clsx from 'clsx';
import { EnterprisePagination } from './EnterprisePagination';

export interface ColumnDef<T> {
  key: string;
  header: string;
  accessor?: (row: T) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  render?: (value: any, row: T, index: number) => React.ReactNode;
}

interface EnterpriseDataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  keyField: keyof T | ((row: T) => string);
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  density?: 'compact' | 'comfortable';
  enableSelection?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  bulkActions?: { label: string; icon?: React.ElementType; onClick: (ids: string[]) => void; variant?: 'danger' | 'primary' }[];
  actions?: (row: T) => React.ReactNode;
  onRowClick?: (row: T) => void;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
  };
  stickyHeader?: boolean;
}

export function EnterpriseDataTable<T extends Record<string, any>>({
  columns,
  data,
  keyField,
  isLoading = false,
  isError = false,
  errorMessage = 'Failed to retrieve tabular records from ERP backend.',
  emptyMessage = 'No records found matching current query criteria.',
  density = 'compact',
  enableSelection = false,
  selectedIds = [],
  onSelectionChange,
  bulkActions,
  actions,
  onRowClick,
  pagination,
  stickyHeader = false,
}: EnterpriseDataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(
    columns.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const getKey = (row: T): string => {
    if (typeof keyField === 'function') return keyField(row);
    return String(row[keyField]);
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortKey(null);
        setSortDirection('asc');
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    return [...data].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (valA === valB) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      return sortDirection === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [data, sortKey, sortDirection]);

  const allSelected = data.length > 0 && selectedIds.length === data.length;
  const someSelected = selectedIds.length > 0 && selectedIds.length < data.length;

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange([]);
    } else {
      onSelectionChange(data.map(getKey));
    }
  };

  const handleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const activeColumns = columns.filter((c) => visibleColumns[c.key] !== false);

  return (
    <div className="erp-table-container shadow-erp-sm">
      {/* Table Sub-toolbar: Selection & Column Visibility */}
      <div className="px-3 py-1.5 bg-[#FAFCFE] border-b border-[#DCE3EA] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {enableSelection && selectedIds.length > 0 ? (
            <div className="flex items-center gap-2 bg-[#E1EDF8] px-2 py-0.5 rounded border border-[#95C1E7]">
              <span className="font-semibold text-[#174A7E]">{selectedIds.length} selected</span>
              {bulkActions?.map((action, idx) => (
                <button
                  key={idx}
                  onClick={() => action.onClick(selectedIds)}
                  className={clsx(
                    'px-2 py-0.5 rounded text-[11px] font-medium transition-colors flex items-center gap-1',
                    action.variant === 'danger'
                      ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                      : 'bg-[#174A7E] text-white hover:bg-[#12385D]'
                  )}
                >
                  {action.icon && <action.icon size={11} />}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
              Record Ledger ({data.length} entries)
            </span>
          )}
        </div>

        {/* Column visibility dropdown */}
        <div className="relative">
          <button
            onClick={() => setColMenuOpen(!colMenuOpen)}
            className="flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#174A7E] px-1.5 py-0.5 rounded hover:bg-[#F1F4F8] transition-colors"
          >
            <Columns size={12} />
            <span>Columns</span>
            <ChevronDown size={10} />
          </button>

          {colMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setColMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-[#DCE3EA] rounded-[3px] shadow-erp-lg py-1 z-20">
                <div className="px-2.5 py-1 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider border-b border-[#EDF2F7]">
                  Column Visibility
                </div>
                {columns.map((c) => (
                  <label
                    key={c.key}
                    className="flex items-center gap-2 px-2.5 py-1 hover:bg-[#F0F6FC] cursor-pointer text-xs text-[#1E293B]"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns[c.key] !== false}
                      onChange={(e) =>
                        setVisibleColumns((prev) => ({ ...prev, [c.key]: e.target.checked }))
                      }
                      className="rounded border-[#CBD5E1] text-[#174A7E] focus:ring-0"
                    />
                    <span>{c.header}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Table Content */}
      <div className="overflow-x-auto">
        <table className={clsx('erp-table', density === 'compact' && 'erp-table-dense')}>
          <thead className={clsx(stickyHeader && 'sticky top-0 z-10')}>
            <tr>
              {enableSelection && (
                <th style={{ width: '38px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={handleSelectAll}
                    className="rounded border-[#CBD5E1] text-[#174A7E] focus:ring-0 cursor-pointer"
                  />
                </th>
              )}

              {activeColumns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    style={{
                      width: col.width,
                      textAlign: col.align || 'left',
                    }}
                    className={clsx(col.sortable !== false && 'cursor-pointer hover:bg-[#EDF2F7]')}
                    onClick={() => col.sortable !== false && handleSort(col.key)}
                  >
                    <div
                      className={clsx(
                        'inline-flex items-center gap-1',
                        col.align === 'right' && 'justify-end w-full',
                        col.align === 'center' && 'justify-center w-full'
                      )}
                    >
                      <span>{col.header}</span>
                      {col.sortable !== false && (
                        <span className="text-[#94A3B8]">
                          {isSorted ? (
                            sortDirection === 'asc' ? (
                              <ArrowUp size={11} className="text-[#174A7E]" />
                            ) : (
                              <ArrowDown size={11} className="text-[#174A7E]" />
                            )
                          ) : (
                            <ArrowUpDown size={10} className="opacity-40" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}

              {actions && <th style={{ width: '90px', textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {isLoading && (
              <tr>
                <td
                  colSpan={activeColumns.length + (enableSelection ? 1 : 0) + (actions ? 1 : 0)}
                  className="py-12 text-center text-[#64748B]"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="animate-spin text-[#174A7E]" size={24} />
                    <span className="text-xs font-medium">Fetching enterprise dataset records...</span>
                  </div>
                </td>
              </tr>
            )}

            {isError && (
              <tr>
                <td
                  colSpan={activeColumns.length + (enableSelection ? 1 : 0) + (actions ? 1 : 0)}
                  className="py-10 text-center text-[#DC2626]"
                >
                  <p className="font-semibold text-xs">{errorMessage}</p>
                </td>
              </tr>
            )}

            {!isLoading && !isError && sortedData.length === 0 && (
              <tr>
                <td
                  colSpan={activeColumns.length + (enableSelection ? 1 : 0) + (actions ? 1 : 0)}
                  className="py-12 text-center text-[#64748B]"
                >
                  <Inbox size={32} className="mx-auto text-[#CBD5E1] mb-2" />
                  <p className="text-xs font-medium text-[#475569]">{emptyMessage}</p>
                </td>
              </tr>
            )}

            {!isLoading &&
              !isError &&
              sortedData.map((row, idx) => {
                const id = getKey(row);
                const isSelected = selectedIds.includes(id);

                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick && onRowClick(row)}
                    className={clsx(
                      isSelected && 'selected',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {enableSelection && (
                      <td style={{ textAlign: 'center' }} onClick={(e) => handleSelectRow(id, e)}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="rounded border-[#CBD5E1] text-[#174A7E] focus:ring-0 cursor-pointer"
                        />
                      </td>
                    )}

                    {activeColumns.map((col) => {
                      const rawVal = row[col.key];
                      return (
                        <td
                          key={col.key}
                          style={{ textAlign: col.align || 'left' }}
                          className="tabular-nums"
                        >
                          {col.render
                            ? col.render(rawVal, row, idx)
                            : col.accessor
                            ? col.accessor(row)
                            : rawVal != null
                            ? String(rawVal)
                            : '—'}
                        </td>
                      );
                    })}

                    {actions && (
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        {actions(row)}
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && (
        <EnterprisePagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.onPageChange}
          onPageSizeChange={pagination.onPageSizeChange}
        />
      )}
    </div>
  );
}
