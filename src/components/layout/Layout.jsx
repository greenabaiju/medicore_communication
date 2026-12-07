import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function Layout() {
  return (
    <div className="min-h-screen bg-[#F1FAF9] text-[#17343D]">
      {/* Pure CSS mobile drawer toggle — no JavaScript state */}
      <input type="checkbox" id="sidebar-toggle" className="peer hidden" />

      <Sidebar />

      <div className="lg:pl-[256px] min-h-screen flex flex-col">
        <Topbar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
