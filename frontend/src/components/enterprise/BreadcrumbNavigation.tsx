import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbNavigationProps {
  customItems?: BreadcrumbItem[];
}

export const BreadcrumbNavigation: React.FC<BreadcrumbNavigationProps> = ({ customItems }) => {
  const location = useLocation();

  const getBreadcrumbs = (): BreadcrumbItem[] => {
    if (customItems && customItems.length > 0) return customItems;

    const pathSegments = location.pathname.split('/').filter(Boolean);
    const items: BreadcrumbItem[] = [{ label: 'Enterprise Suite', to: '/' }];

    if (pathSegments.length === 0) {
      items.push({ label: 'Overview Dashboard' });
      return items;
    }

    let currentPath = '';
    const labelMap: Record<string, string> = {
      datasets: 'Dataset Management',
      overview: 'Overview',
      upload: 'Upload Center',
      versions: 'Version History',
      quality: 'Quality Assessment',
      profile: 'Profiling Center',
      'missing-values': 'Missing Values',
      duplicates: 'Duplicate Detection',
      consistency: 'Consistency Analysis',
      'validation-rules': 'Validation Rules',
      'validation-results': 'Validation Results',
      processing: 'Data Processing',
      clean: 'Preprocessing Studio',
      preprocessing: 'Preprocessing',
      outliers: 'Outlier Detection',
      statistics: 'Statistical Analysis',
      visualization: 'Visualization Studio',
      reports: 'Quality Reports',
      history: 'Analysis History',
      comparisons: 'Dataset Comparison',
      settings: 'System Settings',
      admin: 'Administration',
      users: 'User Directory',
      system: 'System Configuration',
      score: 'Quality Scorecard',
    };

    pathSegments.forEach((segment) => {
      currentPath += `/${segment}`;
      const friendlyLabel = labelMap[segment] || segment.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
      items.push({
        label: friendlyLabel,
        to: currentPath,
      });
    });

    return items;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <nav className="flex items-center space-x-1.5 text-xs text-[#64748B] select-none" aria-label="Breadcrumb">
      <Link
        to="/"
        className="flex items-center gap-1 hover:text-[#174A7E] transition-colors text-[#64748B]"
        title="Enterprise Home"
      >
        <Home size={12} className="text-[#64748B]" />
      </Link>

      {breadcrumbs.map((item, index) => {
        const isLast = index === breadcrumbs.length - 1;
        return (
          <React.Fragment key={index}>
            <ChevronRight size={11} className="text-[#94A3B8] flex-shrink-0" />
            {isLast || !item.to ? (
              <span className="font-semibold text-[#1E293B] truncate max-w-xs">{item.label}</span>
            ) : (
              <Link to={item.to} className="hover:text-[#174A7E] transition-colors truncate max-w-xs">
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
