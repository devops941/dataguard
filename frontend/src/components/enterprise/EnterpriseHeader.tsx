import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Bell,
  HelpCircle,
  Settings,
  User,
  LogOut,
  ChevronDown,
  Database,
  Menu,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';
import { authService } from '../../services/authService';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface EnterpriseHeaderProps {
  onToggleMobileMenu: () => void;
}

export const EnterpriseHeader: React.FC<EnterpriseHeaderProps> = ({ onToggleMobileMenu }) => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();
  const user = authService.getStoredUser();

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/datasets?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'DA';

  return (
    <header className="h-14 bg-white border-b border-[#DCE3EA] px-4 md:px-5 flex items-center justify-between sticky top-0 z-30 flex-shrink-0">
      {/* Left side: Mobile menu toggle & Global Dataset Selector */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onToggleMobileMenu}
          className="md:hidden w-9 h-9 rounded-[4px] border border-[#DCE3EA] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B]"
          title="Open Navigation"
        >
          <Menu size={16} />
        </button>

        {/* Pro Unified Active Dataset Selector Pill */}
        <div className="flex items-center h-9 bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#DCE3EA] rounded-[4px] px-2.5 gap-2 transition-colors">
          <div className="flex items-center gap-1.5 text-[#174A7E] flex-shrink-0">
            <Database size={14} className="text-[#174A7E]" />
            <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider select-none">
              Dataset:
            </span>
          </div>

          <div className="relative flex items-center">
            <select
              value={activeDatasetId}
              onChange={(e) => setActiveDatasetId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#174A7E] focus:outline-none cursor-pointer pr-5 max-w-[180px] sm:max-w-[220px] truncate appearance-none"
            >
              {datasets.length === 0 ? (
                <option value="">No Datasets Uploaded</option>
              ) : (
                datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {d.quality_score ? `(${d.quality_score}%)` : ''}
                  </option>
                ))
              )}
            </select>
            <ChevronDown size={13} className="text-[#64748B] absolute right-0 pointer-events-none" />
          </div>
        </div>

        {/* Status Badges: Rows and Quality Score */}
        {activeDataset && (
          <div className="hidden lg:flex items-center gap-1.5 pl-1.5">
            <div className="h-9 px-2.5 rounded-[4px] bg-[#F8FAFC] border border-[#DCE3EA] text-[11px] font-mono font-medium text-[#475569] flex items-center">
              {activeDataset.row_count?.toLocaleString() || 0} ROWS
            </div>
            {activeDataset.quality_score && (
              <div
                className={`h-9 px-2.5 rounded-[4px] text-[11px] font-mono font-semibold border flex items-center gap-1.5 ${
                  activeDataset.quality_score >= 80
                    ? 'bg-emerald-50 text-[#16834A] border-emerald-200'
                    : 'bg-amber-50 text-[#D97706] border-amber-200'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span>{activeDataset.quality_score}% QUALITY</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center: Global Search Bar */}
      <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md xl:max-w-lg mx-4">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] w-3.5 h-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Global search datasets, validation rules, reports (Press Enter)..."
            className="w-full h-9 pl-8.5 pr-14 text-xs bg-[#F8FAFC] border border-[#DCE3EA] rounded-[4px] text-[#1E293B] placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#174A7E] focus:ring-1 focus:ring-[#174A7E] transition-all"
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#94A3B8] px-1.5 py-0.5 rounded bg-white border border-[#DCE3EA] select-none pointer-events-none">
            Ctrl+K
          </span>
        </div>
      </form>

      {/* Right side tools & User Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Help icon */}
        <div className="relative">
          <button
            onClick={() => setHelpOpen(!helpOpen)}
            className="w-9 h-9 rounded-[4px] border border-[#DCE3EA] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] hover:text-[#174A7E] transition-colors"
            title="DataGuard Documentation & Help"
          >
            <HelpCircle size={15} />
          </button>

          {helpOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setHelpOpen(false)} />
              <div className="absolute right-0 top-full mt-1.5 w-64 bg-white border border-[#DCE3EA] rounded-[4px] shadow-erp-lg z-30 p-3 text-xs">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-[#EDF2F7] font-bold text-[#1E293B]">
                  <ShieldCheck size={16} className="text-[#174A7E]" />
                  <span>DataGuard ERP Help</span>
                </div>
                <p className="text-[#64748B] text-[11px] leading-relaxed mb-3">
                  Autonomous dataset quality inspection platform conforming to Enterprise ERP standards.
                </p>
                <div className="space-y-1 text-[#174A7E] text-[11px] font-medium">
                  <a href="#docs" className="block hover:underline">Documentation & API Spec</a>
                  <a href="#rules" className="block hover:underline">Validation Rules Reference</a>
                  <a href="#support" className="block hover:underline">Contact System Admin</a>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setNotificationOpen(!notificationOpen)}
            className="w-9 h-9 rounded-[4px] border border-[#DCE3EA] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] hover:text-[#174A7E] transition-colors relative"
            title="Enterprise System Notifications"
          >
            <Bell size={15} />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
          </button>

          {notificationOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setNotificationOpen(false)} />
              <div className="absolute right-0 top-full mt-1.5 w-80 bg-white border border-[#DCE3EA] rounded-[4px] shadow-erp-lg z-30 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-[#FAFCFE] border-b border-[#DCE3EA] flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E293B]">System Notifications</span>
                  <span className="text-[10px] font-semibold text-[#174A7E] bg-[#E1EDF8] px-1.5 py-0.2 rounded">
                    3 New
                  </span>
                </div>
                <div className="divide-y divide-[#EDF2F7] max-h-72 overflow-y-auto">
                  <div className="p-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer text-xs">
                    <p className="font-semibold text-[#1E293B]">Profiling Completed</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Customer_Master_360.csv scored 92% across 24 columns.
                    </p>
                    <span className="text-[10px] text-[#94A3B8] mt-1 block">12 minutes ago</span>
                  </div>
                  <div className="p-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer text-xs">
                    <p className="font-semibold text-[#D97706]">Validation Rule Triggered</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Age Range Check detected 14 outlier violations in Telemetry.
                    </p>
                    <span className="text-[10px] text-[#94A3B8] mt-1 block">1 hour ago</span>
                  </div>
                  <div className="p-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer text-xs">
                    <p className="font-semibold text-[#16834A]">Audit Report Export Ready</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      SOX Compliance report generated in PDF and XLSX formats.
                    </p>
                    <span className="text-[10px] text-[#94A3B8] mt-1 block">3 hours ago</span>
                  </div>
                </div>
                <div className="p-2 border-t border-[#EDF2F7] bg-[#F8FAFC] text-center">
                  <Link
                    to="/reports/history"
                    onClick={() => setNotificationOpen(false)}
                    className="text-xs text-[#174A7E] font-medium hover:underline"
                  >
                    View All Audit Logs &amp; Events
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Settings shortcut */}
        <button
          onClick={() => navigate('/settings')}
          className="w-9 h-9 rounded-[4px] border border-[#DCE3EA] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] hover:text-[#174A7E] transition-colors"
          title="Enterprise Settings"
        >
          <Settings size={15} />
        </button>

        <div className="h-5 w-px bg-[#DCE3EA] mx-0.5" />

        {/* User Profile Dropdown Pill */}
        <div className="relative">
          <button
            onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            className="h-9 px-2.5 rounded-[4px] border border-[#DCE3EA] hover:bg-[#F8FAFC] flex items-center gap-2 transition-all cursor-pointer"
          >
            <div className="w-6 h-6 rounded-[3px] bg-[#174A7E] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
              {initials}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-[#1E293B] max-w-28 truncate">
                {user?.full_name || 'DataGuard Admin'}
              </p>
              <span className="text-[10px] text-[#64748B] capitalize">{user?.role || 'Admin'}</span>
            </div>
            <ChevronDown size={12} className="text-[#64748B] ml-0.5" />
          </button>

          {userDropdownOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setUserDropdownOpen(false)} />
              <div className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-[#DCE3EA] rounded-[4px] shadow-erp-lg z-30 py-1 text-xs">
                <div className="px-3 py-2 border-b border-[#EDF2F7]">
                  <p className="font-semibold text-[#1E293B]">{user?.full_name || 'DataGuard Admin'}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{user?.email || 'admin@dataguard.corp'}</p>
                  <div className="mt-1">
                    <span className="inline-block text-[10px] font-semibold px-1.5 py-0.2 bg-[#F1F4F8] text-[#174A7E] rounded border border-[#DCE3EA]">
                      Role: {user?.role || 'Administrator'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    navigate('/settings');
                    setUserDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[#334155] hover:bg-[#F0F6FC] hover:text-[#174A7E] transition-colors text-left"
                >
                  <User size={13} />
                  <span>User Profile & Security</span>
                </button>

                <button
                  onClick={() => {
                    navigate('/admin/users');
                    setUserDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[#334155] hover:bg-[#F0F6FC] hover:text-[#174A7E] transition-colors text-left"
                >
                  <Settings size={13} />
                  <span>Access Management</span>
                </button>

                <div className="border-t border-[#EDF2F7] mt-1 pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-[#DC2626] hover:bg-rose-50 transition-colors text-left font-medium"
                  >
                    <LogOut size={13} />
                    <span>Sign Out Enterprise Session</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
