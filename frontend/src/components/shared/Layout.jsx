// ============================================================
// Layout - Sidebar + Main content wrapper
// ============================================================
import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity, LayoutDashboard, User, Clock, Sparkles,
  LogOut, Sun, Moon, Bell, Menu, X, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import NotificationPanel from './NotificationPanel';

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/profile', icon: User, label: 'Profile' },
  { path: '/history', icon: Clock, label: 'History' },
  { path: '/ai-suggestions', icon: Sparkles, label: 'AI Suggestions' },
];

export default function Layout() {
  const { user, logout, theme, toggleTheme } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const unreadCount = user?.notifications?.filter(n => !n.read).length || 0;

  return (
    <div className={`flex min-h-screen ${theme === 'light' ? 'light bg-slate-50' : 'bg-[#0a0a0f]'}`}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Sidebar ───────────────────────────────────────── */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 z-30 flex flex-col
        ${theme === 'light' ? 'bg-white border-r border-slate-200' : 'bg-[#111118] border-r border-white/5'}
        transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:z-auto
      `}>
        {/* Logo */}
        <div className="p-6 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-green-500/15 border border-green-500/20 flex items-center justify-center flex-shrink-0">
            <Activity className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h1 className={`font-display text-base font-bold ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
              SmartHealth
            </h1>
            <p className="text-xs text-white/30">AI Health Tracker</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5 text-white/40" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-1">
          {NAV_ITEMS.map(({ path, icon: Icon, label }) => (
            <NavLink key={path} to={path} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`
              }>
              {({ isActive }) => (
                <>
                  <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-green-400' : ''}`} />
                  <span>{label}</span>
                  {isActive && <ChevronRight className="w-3 h-3 ml-auto text-green-400/60" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User info + actions */}
        <div className={`p-4 border-t ${theme === 'light' ? 'border-slate-200' : 'border-white/5'}`}>
          <div className={`flex items-center gap-3 p-3 rounded-xl mb-3 ${theme === 'light' ? 'bg-slate-50' : 'bg-white/5'}`}>
            <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <span className="text-green-400 text-sm font-bold">
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div className="overflow-hidden">
              <p className={`text-sm font-semibold truncate ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>
                {user?.name}
              </p>
              <p className="text-xs text-white/30 truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className={`nav-item w-full ${theme === 'light' ? 'text-red-500 hover:bg-red-50' : 'text-red-400/70 hover:text-red-400 hover:bg-red-400/10'}`}>
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className={`
          sticky top-0 z-10 flex items-center gap-4 px-6 py-4
          ${theme === 'light' ? 'bg-white/80 border-b border-slate-200' : 'bg-[#0a0a0f]/80 border-b border-white/5'}
          backdrop-blur-md
        `}>
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className={`w-5 h-5 ${theme === 'light' ? 'text-slate-600' : 'text-white/60'}`} />
          </button>

          <div className="flex-1" />

          {/* Theme toggle */}
          <button onClick={toggleTheme}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all
            ${theme === 'light' ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}>
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button onClick={() => setNotifOpen(!notifOpen)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all relative
              ${theme === 'light' ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}>
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && <NotificationPanel onClose={() => setNotifOpen(false)} />}
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 p-6 animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
