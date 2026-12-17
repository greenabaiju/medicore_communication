import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PhoneCall,
  MessageSquare,
  Users,
  CalendarCheck2,
  CalendarDays,
  BarChart3,
  UserCog,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import {
  getStoredUser,
  getRoleDashboardPath,
  clearAuthSession,
} from '../../utils/auth';
import { loadStore, STORE_UPDATE_EVENT } from '../../data/dummyStore';

function readSidebarBadges() {
  const store = loadStore();
  return {
    unbookedCalls: (store.calls || []).filter((c) => !c.appointmentGiven).length,
    unreadWhatsApp: (store.whatsappMessages || []).filter(
      (m) => m.type !== 'Outgoing' && !m.appointmentBooked
    ).length,
  };
}

export function Sidebar() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const dashboardPath = getRoleDashboardPath(user?.role);

  const [badges, setBadges] = useState(readSidebarBadges);

  useEffect(() => {
    const handleSync = () => setBadges(readSidebarBadges());
    window.addEventListener(STORE_UPDATE_EVENT, handleSync);
    return () => window.removeEventListener(STORE_UPDATE_EVENT, handleSync);
  }, []);

  const closeMobileDrawer = () => {
    const toggle = document.getElementById('sidebar-toggle');
    if (toggle) toggle.checked = false;
  };

  const handleLogout = () => {
    closeMobileDrawer();
    clearAuthSession();
    navigate('/', { replace: true });
  };

  const baseLink =
    'w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors';
  const activeLink =
    'bg-[#159A9A] text-white shadow-[0_2px_6px_rgba(21,154,154,0.22)]';
  const inactiveLink =
    'text-[#17343D] hover:bg-[#DDF3F2] hover:text-[#075B5B]';

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      <label
        htmlFor="sidebar-toggle"
        aria-label="Close navigation"
        className="fixed inset-0 z-40 bg-[#17343D]/35 backdrop-blur-[1px] hidden peer-checked:block lg:hidden cursor-pointer"
      />

      <aside className="fixed top-0 left-0 z-50 h-screen w-[256px] bg-[#E8F6F5] border-r border-[#DCEDEC] flex flex-col -translate-x-full peer-checked:translate-x-0 lg:translate-x-0 transition-transform duration-200">
        {/* Brand Logo */}
        <div className="h-[68px] px-5 flex items-center justify-between border-b border-[#DCEDEC]">
          <Link to={dashboardPath} className="inline-block">
            <BrandLogo variant="default" subtitle="Hospital CRM" />
          </Link>

          <label
            htmlFor="sidebar-toggle"
            className="lg:hidden p-1.5 rounded-lg text-[#075B5B] hover:bg-[#DDF3F2] cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </label>
        </div>

        {/* Navigation Links */}
        <nav
          onClick={(e) => {
            if (e.target.closest('a')) closeMobileDrawer();
          }}
          className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1"
        >
          <p className="px-3 mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#62777D]">
            Navigation
          </p>

          <NavLink
            to={dashboardPath}
            end
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <span className="flex items-center gap-3 min-w-0">
                <LayoutDashboard
                  className={`h-[17px] w-[17px] shrink-0 ${
                    isActive ? 'text-white' : 'text-[#075B5B]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">Dashboard</span>
              </span>
            )}
          </NavLink>

          <NavLink
            to="/calls"
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <PhoneCall
                    className={`h-[17px] w-[17px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#075B5B]'
                    }`}
                    strokeWidth={1.75}
                  />
                  <span className="truncate">Call Management</span>
                </span>
                {badges.unbookedCalls > 0 && (
                  <span
                    className={`ml-2 px-2 py-0.5 text-[11px] font-semibold rounded-full tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#075B5B] border border-[#DCEDEC]'
                    }`}
                  >
                    {badges.unbookedCalls}
                  </span>
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/whatsapp"
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <MessageSquare
                    className={`h-[17px] w-[17px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#075B5B]'
                    }`}
                    strokeWidth={1.75}
                  />
                  <span className="truncate">WhatsApp Management</span>
                </span>
                {badges.unreadWhatsApp > 0 && (
                  <span
                    className={`ml-2 px-2 py-0.5 text-[11px] font-semibold rounded-full tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#075B5B] border border-[#DCEDEC]'
                    }`}
                  >
                    {badges.unreadWhatsApp}
                  </span>
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/patients"
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <span className="flex items-center gap-3 min-w-0">
                <Users
                  className={`h-[17px] w-[17px] shrink-0 ${
                    isActive ? 'text-white' : 'text-[#075B5B]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">Patient Management</span>
              </span>
            )}
          </NavLink>

          <NavLink
            to="/appointments"
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <span className="flex items-center gap-3 min-w-0">
                <CalendarCheck2
                  className={`h-[17px] w-[17px] shrink-0 ${
                    isActive ? 'text-white' : 'text-[#075B5B]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">Appointments</span>
              </span>
            )}
          </NavLink>

          <NavLink
            to="/calendar"
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <span className="flex items-center gap-3 min-w-0">
                <CalendarDays
                  className={`h-[17px] w-[17px] shrink-0 ${
                    isActive ? 'text-white' : 'text-[#075B5B]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">Calendar</span>
              </span>
            )}
          </NavLink>

          <NavLink
            to="/reports"
            className={({ isActive }) =>
              `${baseLink} ${isActive ? activeLink : inactiveLink}`
            }
          >
            {({ isActive }) => (
              <span className="flex items-center gap-3 min-w-0">
                <BarChart3
                  className={`h-[17px] w-[17px] shrink-0 ${
                    isActive ? 'text-white' : 'text-[#075B5B]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">Reports</span>
              </span>
            )}
          </NavLink>

          {(user?.role === 'admin' || user?.role === 'doctor') && (
            <>
              <NavLink
                to="/staff"
                className={({ isActive }) =>
                  `${baseLink} ${isActive ? activeLink : inactiveLink}`
                }
              >
                {({ isActive }) => (
                  <span className="flex items-center gap-3 min-w-0">
                    <UserCog
                      className={`h-[17px] w-[17px] shrink-0 ${
                        isActive ? 'text-white' : 'text-[#075B5B]'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="truncate">Staff Management</span>
                  </span>
                )}
              </NavLink>

              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `${baseLink} ${isActive ? activeLink : inactiveLink}`
                }
              >
                {({ isActive }) => (
                  <span className="flex items-center gap-3 min-w-0">
                    <Settings
                      className={`h-[17px] w-[17px] shrink-0 ${
                        isActive ? 'text-white' : 'text-[#075B5B]'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="truncate">Settings</span>
                  </span>
                )}
              </NavLink>
            </>
          )}
        </nav>

        {/* Bottom Sign Out */}
        <div className="p-3.5 border-t border-[#DCEDEC]">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-[#17343D] hover:bg-[#FDECEC] hover:text-[#A83838] transition-colors cursor-pointer"
          >
            <LogOut className="h-[17px] w-[17px] text-[#075B5B]" strokeWidth={1.75} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
