import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Menu } from 'lucide-react';
import {
  getStoredUser,
  getUserInitials,
  formatRoleLabel,
  syncSessionWithStaffAccounts,
  USER_UPDATE_EVENT,
} from '../../utils/auth';
import { loadStore, STORE_UPDATE_EVENT } from '../../data/dummyStore';

export function Topbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    const syncFromStore = () => {
      const result = syncSessionWithStaffAccounts(loadStore().staffAccounts || []);
      if (result.status === 'revoked') {
        navigate('/', { replace: true });
      } else {
        setUser(getStoredUser());
      }
    };
    window.addEventListener(USER_UPDATE_EVENT, syncUser);
    window.addEventListener(STORE_UPDATE_EVENT, syncFromStore);
    return () => {
      window.removeEventListener(USER_UPDATE_EVENT, syncUser);
      window.removeEventListener(STORE_UPDATE_EVENT, syncFromStore);
    };
  }, [navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/patients?search=${encodeURIComponent(q)}` : '/patients');
  };

  const displayName = user?.name || user?.employeeId || 'MediCore User';
  const displayRole = formatRoleLabel(user?.role);
  const initials = getUserInitials(displayName);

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

        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search
            className="h-4 w-4 text-[#075B5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.8}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patients by name, ID, or phone..."
            className="w-full pl-10 pr-4 py-2 text-[13.5px] bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
          />
        </form>
      </div>

      {/* Right: Signed-in Profile */}
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#BCE3E1] text-[#075B5B] font-semibold text-xs flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="hidden sm:block leading-tight">
          <p className="text-[13px] font-semibold text-[#17343D]">{displayName}</p>
          <p className="text-[11.5px] text-[#62777D]">{displayRole}</p>
        </div>
      </div>
    </header>
  );
}
