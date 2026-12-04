import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { EnterpriseSidebar } from '../enterprise/EnterpriseSidebar';
import { EnterpriseHeader } from '../enterprise/EnterpriseHeader';

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-[#F1F4F8] text-[#1E293B]">
      {/* Enterprise Left Sidebar (250px / 72px) */}
      <EnterpriseSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <EnterpriseHeader onToggleMobileMenu={() => setMobileOpen(true)} />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto bg-[#F1F4F8]">
          <div className="p-4 md:p-6 max-w-[1920px] mx-auto space-y-4">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
