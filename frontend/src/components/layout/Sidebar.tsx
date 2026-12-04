import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  Upload,
  Search,
  ShieldCheck,
  TrendingUp,
  Wrench,
  GitCompare,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react';
import clsx from 'clsx';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  section?: string;
}

const navItems: NavItem[] = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Datasets', to: '/datasets', icon: Database },
  { label: 'Upload', to: '/upload', icon: Upload, section: 'Data' },
  { label: 'Profiling', to: '/datasets/latest/profile', icon: Search },
  { label: 'Quality', to: '/datasets/latest/quality', icon: ShieldCheck },
  { label: 'Outliers', to: '/datasets/latest/outliers', icon: TrendingUp },
  { label: 'Cleaning Studio', to: '/datasets/latest/clean', icon: Wrench, section: 'Tools' },
  { label: 'Comparisons', to: '/comparisons', icon: GitCompare },
  { label: 'Reports', to: '/reports', icon: FileText, section: 'Reports' },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to.replace('/latest', ''));
  };

  return (
    <aside
      className={clsx(
        'h-screen flex flex-col sticky top-0 transition-all duration-300 z-30',
        'glass-panel border-r border-white/10',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-sky-500 flex items-center justify-center flex-shrink-0 shadow-glow">
          <Shield className="w-4 h-4 text-white" strokeWidth={2.5} />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-white leading-none">DataGuard</h1>
            <p className="text-xs text-slate-500 mt-0.5">Quality Inspector</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = isActive(item.to);

          const prevItem = navItems[idx - 1];
          const showDivider = item.section && (!prevItem || prevItem.section !== item.section);

          return (
            <React.Fragment key={item.to}>
              {showDivider && !collapsed && (
                <p className="px-3 pt-4 pb-1 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  {item.section}
                </p>
              )}
              {showDivider && collapsed && <div className="my-1 border-t border-white/10" />}
              <NavLink
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                  active
                    ? 'bg-teal-500/15 text-teal-400 font-medium border border-teal-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5',
                  collapsed && 'justify-center px-2'
                )}
              >
                <Icon
                  className={clsx(
                    'w-4.5 h-4.5 flex-shrink-0',
                    active ? 'text-teal-400' : 'text-slate-500'
                  )}
                  size={18}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-teal-400" />
                )}
              </NavLink>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-white/10 flex-shrink-0">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={clsx(
            'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all text-sm',
            collapsed && 'justify-center'
          )}
        >
          {collapsed ? (
            <ChevronRight size={16} />
          ) : (
            <>
              <ChevronLeft size={16} />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
