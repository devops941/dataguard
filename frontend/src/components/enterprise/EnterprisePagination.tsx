import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface EnterprisePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export const EnterprisePagination: React.FC<EnterprisePaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
}) => {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="bg-white border-t border-[#DCE3EA] px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
      {/* Range summary */}
      <div className="flex items-center gap-3">
        <span>
          Showing <strong className="text-[#1E293B] tabular-nums">{startItem}</strong> to{' '}
          <strong className="text-[#1E293B] tabular-nums">{endItem}</strong> of{' '}
          <strong className="text-[#1E293B] tabular-nums">{totalItems}</strong> records
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5 border-l border-[#DCE3EA] pl-3">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="erp-select text-xs h-6 py-0 px-2 pr-5"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Pagination controls */}
      <div className="flex items-center space-x-1">
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          className="erp-btn-icon w-6 h-6 disabled:opacity-40"
          title="First Page"
        >
          <ChevronsLeft size={13} />
        </button>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="erp-btn-icon w-6 h-6 disabled:opacity-40"
          title="Previous Page"
        >
          <ChevronLeft size={13} />
        </button>

        <span className="px-2 font-medium text-[#1E293B]">
          Page {currentPage} of {Math.max(1, totalPages)}
        </span>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="erp-btn-icon w-6 h-6 disabled:opacity-40"
          title="Next Page"
        >
          <ChevronRight size={13} />
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          className="erp-btn-icon w-6 h-6 disabled:opacity-40"
          title="Last Page"
        >
          <ChevronsRight size={13} />
        </button>
      </div>
    </div>
  );
};
