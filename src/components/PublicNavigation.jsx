// src/components/PublicNavigation.jsx
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Trophy, 
  MessageSquarePlus, 
  Info, 
  ShieldCheck, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles,
  Zap,
  ClipboardCheck,
  LayoutDashboard,
  CalendarDays
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const PublicNavigation = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const { currentUser, isCoordinator, isAdmin } = useAuth();

  const navItems = [
    {
      path: '/',
      label: 'Leaderboard',
      mobileLabel: 'Leaderboard',
      icon: Trophy,
      badge: 'Live'
    },
    {
      path: '/fest-events',
      label: 'Events',
      mobileLabel: 'Events',
      icon: CalendarDays
    },
    {
      path: '/feedback',
      label: 'Student Feedback',
      mobileLabel: 'Feedback',
      icon: MessageSquarePlus,
      badge: 'Voice'
    },
   
    {
      path: '/about',
      label: 'About Portal',
      mobileLabel: 'About',
      icon: Info
    }
  ];

  // Auto-collapse preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('public_nav_collapsed');
    if (saved !== null) {
      setCollapsed(saved === 'true');
    }
  }, []);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('public_nav_collapsed', String(next));
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* ======================================================== */}
      {/* 1. DESKTOP SLIDER SIDEBAR (Visible on laptops & desktops) */}
      {/* ======================================================== */}
      <aside
        className={`hidden lg:flex flex-col fixed left-0 top-0 h-full z-40 transition-all duration-300 ease-in-out ${
          collapsed ? 'w-20' : 'w-64'
        } bg-white/85 backdrop-blur-2xl border-r border-blue-100/80 shadow-[4px_0_24px_rgba(37,99,235,0.06)]`}
      >
        {/* Sidebar Brand Header */}
        <div className="p-4 flex items-center justify-between border-b border-blue-50/80">
          {!collapsed ? (
            <Link to="/" className="flex items-center gap-2 group">
              <img
                src="/MyEventsLogo.png"
                alt="MyEvents"
                className="h-10 w-auto max-w-[130px] object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
              />
              <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-blue-100 text-blue-700 tracking-wider uppercase shrink-0">
                Live
              </span>
            </Link>
          ) : (
            <Link to="/" className="mx-auto" title="MyEvents Live Hub">
              <img
                src="/MyEventsLogo.png"
                alt="MyEvents"
                className="w-9 h-9 object-contain drop-shadow-sm hover:scale-105 transition-transform"
              />
            </Link>
          )}

          {/* Slider Toggle Button */}
          <button
            onClick={toggleCollapse}
            className="p-1.5 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {!collapsed && (
            <div className="px-3 mb-2 text-[10px] font-extrabold tracking-wider text-blue-900/50 uppercase">
              Main Menu
            </div>
          )}

          {navItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-3.5 px-3.5 py-3 rounded-2xl font-bold text-sm transition-all duration-200 group ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 scale-[1.02]'
                    : 'text-slate-600 hover:bg-blue-50/80 hover:text-blue-600'
                } ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  size={20}
                  className={`shrink-0 transition-transform group-hover:scale-110 ${
                    active ? 'text-white' : 'text-slate-500 group-hover:text-blue-600'
                  }`}
                />

                {!collapsed && (
                  <span className="truncate flex-1">{item.label}</span>
                )}

                {!collapsed && item.badge && !active && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-700">
                    {item.badge}
                  </span>
                )}

                {/* Floating tooltip when collapsed */}
                {collapsed && (
                  <div className="absolute left-full ml-3 px-3 py-1.5 bg-blue-950 text-white text-xs font-semibold rounded-xl shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                    {item.label}
                  </div>
                )}
              </Link>
            );
          })}
        </div>

        {/* Sidebar Footer Live Status */}
        <div className="p-4 border-t border-blue-50">
          {!collapsed ? (
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-50/80 to-indigo-50/60 border border-blue-100/60">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-slate-800">
                  Fest Live Engine
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Real-time scoring & student feedback active.
              </p>
            </div>
          ) : (
            <div className="flex justify-center" title="Fest Live Engine Active">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-md shadow-emerald-500/50" />
            </div>
          )}
        </div>
      </aside>

      {/* ======================================================== */}
      {/* 2. MOBILE BOTTOM NAVIGATION BAR (Visible on mobile/tablets) */}
      {/* ======================================================== */}
      <nav className="lg:hidden fixed bottom-3 left-4 right-4 z-50 max-w-sm mx-auto">
        <div className="bg-white/85 backdrop-blur-2xl border border-blue-100/80 rounded-3xl p-1.5 shadow-[0_12px_36px_rgba(37,99,235,0.15)] flex items-center justify-around">
          {navItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex flex-col items-center justify-center transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl px-4 py-1.5 text-white shadow-lg shadow-blue-500/40 scale-105'
                    : 'px-3 py-1.5 text-slate-500 hover:text-blue-600 group'
                }`}
                title={item.label}
                aria-label={item.label}
              >
                <div className="relative">
                  <Icon
                    size={20}
                    className={active ? 'text-white' : 'text-slate-500 group-hover:text-blue-600'}
                  />
                  {item.badge && !active && (
                    <span className="absolute -top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-blue-500" />
                  )}
                </div>

                <span
                  className={`text-[10px] mt-0.5 tracking-tight ${
                    active ? 'font-black text-white' : 'font-bold text-slate-500 group-hover:text-blue-600'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default PublicNavigation;
