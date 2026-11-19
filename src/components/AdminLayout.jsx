// src/components/AdminLayout.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Target,
  LogOut,
  Menu,
  X,
  MessageSquare,
  BarChart3,
  ClipboardCheck,
  ShieldCheck,
  Sparkles,
  Zap,
  Trophy,
  Info
} from 'lucide-react';

const AdminLayout = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { currentUser, userProfile, isCoordinator, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    const wasCoordinator = isCoordinator || location.pathname.startsWith('/coordinator');
    await logout();
    if (wasCoordinator) {
      navigate('/coordinator-login');
    } else {
      navigate('/admin-login');
    }
  };

  const allMenuItems = [
    { path: '/dashboard', icon: LayoutDashboard, name: 'Dashboard', adminOnly: true },
    { path: '/events', icon: Calendar, name: 'Events', adminOnly: true },
    { path: '/teams', icon: Users, name: 'Teams', adminOnly: true },
    { path: '/scores', icon: Target, name: 'Scores', adminOnly: true },
    { path: '/admin/attendance', icon: ClipboardCheck, name: 'Attendance Check-in' },
    { path: '/admin/feedback-manager', icon: MessageSquare, name: 'Feedback Setup', adminOnly: true },
    { path: '/admin/feedback-analytics', icon: BarChart3, name: 'Feedback Analytics', adminOnly: true },
    { path: '/admin/coordinators', icon: ShieldCheck, name: 'Coordinators', adminOnly: true },
    { path: '/coordinator/leaderboard', icon: Trophy, name: 'Leaderboard' },
    { path: '/coordinator/about', icon: Info, name: 'About Portal' },
  ];

  // If user is Attendance Coordinator, only show Attendance, Leaderboard, and About Portal inside portal
  const menuItems = isCoordinator
    ? allMenuItems.filter(item => !item.adminOnly)
    : allMenuItems;

  const mobileBottomItems = isCoordinator
    ? [
        { path: '/admin/attendance', icon: ClipboardCheck, name: 'Attendance' },
        { path: '/coordinator/leaderboard', icon: Trophy, name: 'Leaderboard' },
        { path: '/coordinator/about', icon: Info, name: 'About' },
      ]
    : [
        { path: '/dashboard', icon: LayoutDashboard, name: 'Dashboard' },
        { path: '/admin/attendance', icon: ClipboardCheck, name: 'Attendance' },
        { path: '/coordinator/leaderboard', icon: Trophy, name: 'Leaderboard' },
        { isAction: true, onClick: () => setIsMobileMenuOpen(true), icon: Menu, name: 'More' },
      ];

  const userInitial = userProfile?.name 
    ? userProfile.name.charAt(0).toUpperCase()
    : (currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'A');
  const userName = userProfile?.name || (currentUser?.email ? currentUser.email.split('@')[0] : 'Admin');
  const userRoleTitle = isCoordinator ? 'Attendance Coordinator' : 'Administrator';

  const isActiveRoute = (path) => {
    if (path === '/coordinator/leaderboard' || path === '/admin/leaderboard') {
      return location.pathname === '/coordinator/leaderboard' || location.pathname === '/admin/leaderboard';
    }
    if (path === '/coordinator/about' || path === '/admin/about') {
      return location.pathname === '/coordinator/about' || location.pathname === '/admin/about';
    }
    if (path === '/dashboard') return location.pathname === '/dashboard';
    if (path === '/admin/attendance' || path === '/coordinator/attendance') {
      return (
        location.pathname === '/admin/attendance' ||
        location.pathname === '/coordinator/attendance' ||
        location.pathname === '/attendance'
      );
    }
    if (path === '/admin/coordinators') {
      return location.pathname === '/admin/coordinators';
    }
    if (path === '/admin/feedback-manager') {
      return location.pathname === '/admin/feedback-manager' || location.pathname === '/feedback-manager';
    }
    if (path === '/admin/feedback-analytics') {
      return location.pathname === '/admin/feedback-analytics' || location.pathname === '/feedback-analytics';
    }
    return location.pathname.startsWith(path);
  };

  // Reusable Sidebar Content matching the reference image media_1795115165157_43b35aed.png
  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-5">
      {/* Top Brand & Menu */}
      <div>
        {/* Brand Logo matching MyEvents Admin Panel */}
        <div className="flex items-center justify-between px-3 py-4 mb-6">
          <img
            src="/MyEventsLogo.png"
            alt="MyEvents"
            className="h-10 w-auto max-w-[130px] object-contain shrink-0"
          />
          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
            {isCoordinator ? 'Coordinator' : 'Admin'}
          </span>
        </div>

        {/* User Role Card */}
        <div className="mb-4 mx-1 p-2.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
            {userInitial}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-800 truncate">{userName}</p>
            <p className="text-[10px] font-semibold text-teal-600 truncate">{userRoleTitle}</p>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const active = isActiveRoute(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`relative flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-200 group ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 border-l-4 border-emerald-500 rounded-r-2xl rounded-l-md shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon
                  size={20}
                  className={`shrink-0 transition-colors ${
                    active ? 'text-emerald-600' : 'text-gray-400 group-hover:text-gray-600'
                  }`}
                />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Sign Out Button & Copyright (Matching Image) */}
      <div className="pt-6 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 font-bold text-sm shadow-2xs transition-all active:scale-[0.98]"
        >
          <LogOut size={17} className="text-rose-500" />
          <span>Sign Out</span>
        </button>

        <p className="text-center text-[11px] text-gray-400 font-medium mt-4">
          © 2026 MyEvents
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/80 text-gray-800">
      {/* ======================================================= */}
      {/* 1. DESKTOP PERMANENT SIDEBAR (Matching reference image) */}
      {/* ======================================================= */}
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-68 bg-white z-40 rounded-tr-3xl shadow-[4px_0_30px_rgba(0,0,0,0.03)] border-r border-gray-100">
        {renderSidebarContent()}
      </aside>

      {/* ======================================================= */}
      {/* 2. MOBILE TOP BAR & SLIDE-OUT DRAWER                   */}
      {/* ======================================================= */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-100 z-40 px-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="flex items-center gap-2">
            <img
              src="/MyEventsLogo.png"
              alt="MyEvents"
              className="h-8 w-auto max-w-[120px] object-contain shrink-0"
            />
          </div>
        </div>

        {/* User Initial Avatar */}
        <div className="w-9 h-9 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
          {userInitial}
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] h-full bg-white shadow-2xl rounded-r-3xl z-50 flex flex-col">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* ======================================================= */}
      {/* 3. MAIN CONTENT CONTAINER                               */}
      {/* ======================================================= */}
      <main className="lg:ml-68 min-h-screen pt-20 lg:pt-8 p-4 sm:p-6 lg:p-10 pb-28 lg:pb-10 transition-all duration-300">
        {children}
      </main>

      {/* ======================================================= */}
      {/* 4. MOBILE FLOATING BOTTOM DOCK                          */}
      {/* ======================================================= */}
      <nav className="lg:hidden fixed bottom-3 left-4 right-4 z-40 max-w-sm mx-auto">
        <div className="bg-[#121624] border border-slate-700/60 rounded-3xl p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.35)] flex items-center justify-around">
          {mobileBottomItems.map((item) => {
            const active = item.path ? isActiveRoute(item.path) : false;
            const Icon = item.icon;

            if (item.isAction) {
              return (
                <button
                  key="more-action"
                  onClick={item.onClick}
                  className="flex flex-col items-center justify-center px-4 py-1.5 text-slate-400 hover:text-white transition-all group"
                  aria-label="More Options"
                >
                  <Icon size={20} className="text-slate-400 group-hover:text-slate-200" />
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-200 mt-0.5">
                    {item.name}
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl px-5 py-1.5 text-white shadow-lg shadow-blue-500/40 scale-105'
                    : 'px-4 py-1.5 text-slate-400 hover:text-white group'
                }`}
              >
                <Icon
                  size={20}
                  className={active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}
                />
                <span
                  className={`text-[10px] mt-0.5 ${
                    active ? 'font-black text-white' : 'font-bold text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {item.name}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default AdminLayout;
