import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import GlobalSearch from './GlobalSearch';
import Notifications from './Notifications';

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen" style={{ direction: 'rtl' }}>
      {/* Top bar — search + notifications */}
      <header className="topbar">
        <button
          className="btn btn-icon btn-secondary lg:hidden shrink-0"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          aria-expanded={sidebarOpen}
        >
          <Menu size={18} />
        </button>
        <GlobalSearch />
        <div className="flex items-center gap-2 shrink-0">
          <Notifications />
        </div>
      </header>

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="lg:mr-64 min-h-screen pt-14">
        <div className="p-4 lg:p-6 max-w-[1400px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
