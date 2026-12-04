import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  Upload,
  Layers,
  Search,
  ShieldCheck,
  AlertOctagon,
  Copy,
  CheckCheck,
  Sliders,
  Wrench,
  TrendingUp,
  BarChart2,
  PieChart,
  FileText,
  History,
  GitCompare,
  Settings,
  Users,
  Cpu,
  Shield,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface SubmenuItem {
  id: string;
  label: string;
  to: string;
  icon: React.ElementType;
  badge?: string | number;
  match?: (pathname: string) => boolean;
}

interface NavGroup {
  id: string;
  title: string;
  items: SubmenuItem[];
}

interface EnterpriseSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export const EnterpriseSidebar: React.FC<EnterpriseSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}) => {
  const location = useLocation();
  const { activeDataset } = useActiveDataset();
  const activeId = activeDataset?.id || 'latest';

  const navGroups: NavGroup[] = [
    {
      id: 'management',
      title: 'DATA MANAGEMENT',
      items: [
        {
          id: 'dataset-overview',
          label: 'Dataset Overview',
          to: '/datasets/overview',
          icon: LayoutDashboard,
          match: (path) => path === '/datasets/overview',
        },
        {
          id: 'upload',
          label: 'Upload Dataset',
          to: '/upload',
          icon: Upload,
          match: (path) => path === '/upload',
        },
        {
          id: 'repository',
          label: 'Dataset Repository',
          to: '/datasets',
          icon: Database,
          badge: '5',
          match: (path) => path === '/datasets',
        },
        {
          id: 'versions',
          label: 'Dataset Versions',
          to: `/datasets/${activeId}/versions`,
          icon: Layers,
          match: (path) => path.includes('/versions'),
        },
      ],
    },
    {
      id: 'quality',
      title: 'DATA QUALITY',
      items: [
        {
          id: 'profiling',
          label: 'Data Profiling',
          to: `/datasets/${activeId}/profile`,
          icon: Search,
          match: (path) => path.includes('/profile') || path.includes('/profiling'),
        },
        {
          id: 'quality-assessment',
          label: 'Quality Assessment',
          to: `/datasets/${activeId}/quality`,
          icon: ShieldCheck,
          match: (path) =>
            (path.includes('/quality') || path.includes('/score')) &&
            !path.includes('/rules') &&
            !path.includes('/results') &&
            !path.includes('/missing') &&
            !path.includes('/duplicates') &&
            !path.includes('/consistency'),
        },
        {
          id: 'missing-values',
          label: 'Missing Values',
          to: `/quality/missing-values`,
          icon: AlertOctagon,
          match: (path) => path.includes('/missing-values'),
        },
        {
          id: 'duplicates',
          label: 'Duplicate Detection',
          to: `/quality/duplicates`,
          icon: Copy,
          match: (path) => path.includes('/duplicates'),
        },
        {
          id: 'consistency',
          label: 'Consistency Analysis',
          to: `/quality/consistency`,
          icon: CheckCheck,
          match: (path) => path.includes('/consistency'),
        },
        {
          id: 'validation-rules',
          label: 'Validation Rules',
          to: '/quality/validation-rules',
          icon: Sliders,
          match: (path) => path.includes('/validation-rules'),
        },
        {
          id: 'validation-results',
          label: 'Validation Results',
          to: '/quality/validation-results',
          icon: ShieldCheck,
          match: (path) => path.includes('/validation-results'),
        },
      ],
    },
    {
      id: 'processing',
      title: 'DATA PROCESSING',
      items: [
        {
          id: 'preprocessing',
          label: 'Preprocessing',
          to: `/datasets/${activeId}/clean`,
          icon: Wrench,
          match: (path) => path.includes('/clean') || path.includes('/preprocessing'),
        },
        {
          id: 'outliers',
          label: 'Outlier Detection',
          to: `/datasets/${activeId}/outliers`,
          icon: TrendingUp,
          match: (path) => path.includes('/outliers'),
        },
        {
          id: 'statistics',
          label: 'Statistical Analysis',
          to: `/processing/statistics`,
          icon: BarChart2,
          match: (path) => path.includes('/statistics'),
        },
        {
          id: 'visualization',
          label: 'Visualization Studio',
          to: `/processing/visualization`,
          icon: PieChart,
          match: (path) => path.includes('/visualization'),
        },
      ],
    },
    {
      id: 'reporting',
      title: 'REPORTING',
      items: [
        {
          id: 'reports',
          label: 'Quality Reports',
          to: '/reports',
          icon: FileText,
          match: (path) => path === '/reports',
        },
        {
          id: 'history',
          label: 'Analysis History',
          to: '/reports/history',
          icon: History,
          match: (path) => path.includes('/history'),
        },
        {
          id: 'comparisons',
          label: 'Dataset Comparison',
          to: '/comparisons',
          icon: GitCompare,
          match: (path) => path.includes('/comparisons'),
        },
      ],
    },
    {
      id: 'admin',
      title: 'ADMINISTRATION',
      items: [
        {
          id: 'settings',
          label: 'Settings',
          to: '/settings',
          icon: Settings,
          match: (path) => path === '/settings',
        },
        {
          id: 'admin-users',
          label: 'User Management',
          to: '/admin/users',
          icon: Users,
          match: (path) => path.includes('/admin/users'),
        },
        {
          id: 'admin-system',
          label: 'System Configuration',
          to: '/admin/system',
          icon: Cpu,
          match: (path) => path.includes('/admin/system'),
        },
      ],
    },
  ];

  const isLinkActive = (sub: SubmenuItem) => {
    if (sub.match) {
      return sub.match(location.pathname);
    }
    if (sub.to === '/' && location.pathname === '/') return true;
    if (sub.to !== '/' && location.pathname === sub.to.split('?')[0]) return true;
    return false;
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white select-none">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-[#DCE3EA] flex items-center justify-between bg-white flex-shrink-0">
        <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-[4px] bg-[#174A7E] flex items-center justify-center flex-shrink-0 text-white shadow-erp-sm border border-[#12385D]">
            <Shield size={18} strokeWidth={2.2} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[13px] text-[#174A7E] tracking-tight leading-none">DataGuard</span>
                <span className="text-[9px] font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#0F766E] border border-[#0F766E]/20 rounded">
                  ERP
                </span>
              </div>
              <p className="text-[10px] text-[#64748B] tracking-tight mt-0.5 truncate">Quality &amp; Reliability Suite</p>
            </div>
          )}
        </NavLink>

        {/* Mobile close */}
        <button
          onClick={onMobileClose}
          className="md:hidden erp-btn-icon w-7 h-7 text-[#64748B]"
        >
          <X size={15} />
        </button>
      </div>

      {/* Main Navigation Item: Overview Dashboard */}
      <div className="p-2 border-b border-[#E2E8F0] flex-shrink-0 bg-[#F8FAFC]">
        <NavLink
          to="/"
          title={collapsed ? 'Executive Overview Dashboard' : undefined}
          className={clsx(
            'flex items-center gap-2.5 px-3 py-2 rounded-[3px] text-xs font-semibold transition-all',
            location.pathname === '/'
              ? 'bg-[#174A7E] text-white shadow-sm'
              : 'text-[#1E293B] hover:bg-[#EBF3FB] hover:text-[#174A7E]',
            collapsed && 'justify-center px-1'
          )}
        >
          <LayoutDashboard size={16} className={location.pathname === '/' ? 'text-white' : 'text-[#174A7E]'} />
          {!collapsed && <span className="tracking-tight">Executive Dashboard</span>}
        </NavLink>
      </div>

      {/* Structured Navigation Groups (All 100% Fully Visible - Zero Accordions, Pro ERP Layout) */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3 erp-scroll">
        {navGroups.map((group, groupIdx) => {
          return (
            <div key={group.id} className={clsx(groupIdx > 0 && 'pt-1.5 border-t border-[#EEF2F6]')}>
              {/* Pro Section Header */}
              {!collapsed ? (
                <div className="px-2.5 pb-1 text-[10px] font-bold text-[#64748B] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-[1px] bg-[#0F766E]/60 inline-block flex-shrink-0" />
                  <span className="truncate">{group.title}</span>
                </div>
              ) : (
                <div className="border-t border-[#E2E8F0] my-1" />
              )}

              {/* Direct Unfolded Menu Items */}
              <div className="space-y-0.5 mt-0.5">
                {group.items.map((sub) => {
                  const SubIcon = sub.icon;
                  const active = isLinkActive(sub);

                  return (
                    <NavLink
                      key={sub.to}
                      to={sub.to}
                      title={collapsed ? sub.label : undefined}
                      onClick={onMobileClose}
                      className={clsx(
                        'flex items-center gap-2.5 px-2.5 py-1.5 rounded-[3px] text-xs transition-all relative group',
                        active
                          ? 'bg-[#EBF3FB] text-[#174A7E] font-semibold border-l-[3px] border-[#174A7E]'
                          : 'text-[#334155] font-medium hover:bg-[#F1F5F9] hover:text-[#174A7E]',
                        collapsed && 'justify-center px-1'
                      )}
                    >
                      <SubIcon
                        size={14}
                        className={clsx(
                          'flex-shrink-0 transition-colors',
                          active ? 'text-[#174A7E]' : 'text-[#64748B] group-hover:text-[#174A7E]'
                        )}
                      />
                      {!collapsed && (
                        <div className="flex items-center justify-between flex-1 min-w-0">
                          <span className="truncate">{sub.label}</span>
                          {sub.badge && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 bg-white text-[#174A7E] rounded border border-[#DCE3EA] shadow-2xs">
                              {sub.badge}
                            </span>
                          )}
                        </div>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sidebar Footer with Width Collapse Toggle */}
      <div className="p-2 border-t border-[#DCE3EA] bg-[#F8FAFC] flex-shrink-0">
        <button
          onClick={onToggleCollapse}
          className={clsx(
            'w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#174A7E] hover:bg-white rounded-[3px] border border-transparent hover:border-[#DCE3EA] transition-all',
            collapsed && 'justify-center px-1'
          )}
          title={collapsed ? 'Expand Sidebar (250px)' : 'Collapse Sidebar (72px)'}
        >
          {collapsed ? (
            <ChevronRight size={15} />
          ) : (
            <>
              <ChevronLeft size={15} />
              <span>Collapse Sidebar (72px)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        style={{ width: collapsed ? '72px' : '250px' }}
        className="hidden md:block h-screen sticky top-0 border-r border-[#DCE3EA] bg-white z-30 transition-all duration-200 flex-shrink-0"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-xs" onClick={onMobileClose} />
          <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-erp-lg z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
