import React from 'react';
import { Search, Bell, Menu } from 'lucide-react';

export function Topbar() {
  return (
    <header className="sticky top-0 z-30 h-[68px] bg-white/95 backdrop-blur-[2px] border-b border-[#DCEDEC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile toggle + Compact Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <label
          htmlFor="sidebar-toggle"
          className="lg:hidden p-2 rounded-xl border border-[#DCEDEC] text-[#075B5B] hover:bg-[#E8F6F5] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </label>

        <div className="relative flex-1">
          <Search
            className="h-4 w-4 text-[#075B5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.8}
          />
          <input
            type="text"
            placeholder="Search patients by name, ID, or phone..."
            className="w-full pl-10 pr-4 py-2 text-[13.5px] bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
          />
        </div>
      </div>

      {/* Right: Notifications + Signed-in Profile */}
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          className="relative h-9 w-9 rounded-xl border border-[#DCEDEC] bg-white hover:bg-[#E8F6F5] flex items-center justify-center text-[#075B5B] transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-[17px] w-[17px]" strokeWidth={1.8} />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#159A9A] ring-2 ring-white" />
        </button>

        <div className="h-6 w-px bg-[#DCEDEC] hidden sm:block" />

        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#BCE3E1] text-[#075B5B] font-semibold text-xs flex items-center justify-center shrink-0">
            SJ
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-[13px] font-semibold text-[#17343D]">Sarah Jenkins</p>
            <p className="text-[11.5px] text-[#62777D]">Receptionist</p>
          </div>
        </div>
      </div>
    </header>
  );
}
