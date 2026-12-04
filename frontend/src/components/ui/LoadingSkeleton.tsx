import React from 'react';
import clsx from 'clsx';

interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
  rounded?: boolean;
  circle?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  width,
  height,
  rounded = false,
  circle = false,
}) => {
  return (
    <div
      className={clsx(
        'animate-pulse bg-[#E2E8F0]',
        circle ? 'rounded-full' : rounded ? 'rounded-[3px]' : 'rounded-[2px]',
        className
      )}
      style={{ width, height }}
    />
  );
};

export const CardSkeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={clsx('bg-white border border-[#DCE3EA] rounded-[3px] p-4 space-y-2.5', className)}>
    <Skeleton className="h-3 w-1/3" />
    <Skeleton className="h-6 w-1/2" />
    <Skeleton className="h-2.5 w-2/3" />
  </div>
);

export const TableRowSkeleton: React.FC<{ cols?: number }> = ({ cols = 5 }) => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-3 py-2 border-b border-[#EDF2F7]">
        <Skeleton className={clsx('h-3.5', i === 0 ? 'w-28' : 'w-16')} />
      </td>
    ))}
  </tr>
);

export const PageSkeleton: React.FC = () => (
  <div className="space-y-4">
    <div className="bg-white border-b border-[#DCE3EA] p-4 space-y-2">
      <Skeleton className="h-5 w-44" />
      <Skeleton className="h-3 w-64" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {[...Array(4)].map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
    <div className="bg-white border border-[#DCE3EA] rounded-[3px] p-4 space-y-3">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-32 w-full" />
    </div>
  </div>
);
