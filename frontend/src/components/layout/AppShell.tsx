import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  ClipboardCheck,
  Dumbbell,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  Moon,
  Package,
  Printer,
  QrCode,
  Repeat,
  Search,
  Shield,
  Sun,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiRequest } from '../../lib/api';
import type { RoleSlug, SearchResult } from '../../types';
import { CookieBanner } from '../ui/CookieBanner';
import { FloatingSupport } from '../ui/FloatingSupport';
import { ScrollHelpers } from '../ui/ScrollHelpers';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const NAV_BY_ROLE: Record<RoleSlug, NavItem[]> = {
  admin: [
    { to: '/admin', label: 'System Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/rooms', label: 'Towers & Occupancy', icon: Building2 },
    { to: '/admin/room-changes', label: 'Room Changes', icon: Repeat },
    { to: '/admin/attendance', label: 'Attendance QR', icon: QrCode },
    { to: '/admin/services', label: 'Cleaning & Services', icon: Wrench },
    { to: '/admin/faq-requests', label: 'FAQ Requests', icon: MessageSquarePlus },
    { to: '/admin/sports', label: 'Sports Oversight', icon: Dumbbell },
    { to: '/admin/users', label: 'Users & Roles', icon: Users },
  ],
  student: [
    { to: '/student', label: 'My Dashboard & QR', icon: LayoutDashboard, end: true },
    { to: '/student/room-change', label: 'Room Change', icon: Repeat },
    { to: '/student/services', label: 'Cleaning & Service', icon: Wrench },
    { to: '/student/sports', label: 'Court Bookings', icon: CalendarClock },
    { to: '/student/rentals', label: 'Equipment Rentals', icon: Package },
  ],
  hostel_manager: [
    { to: '/manager', label: 'Hostel Overview', icon: LayoutDashboard, end: true },
    { to: '/manager/rooms', label: 'Towers & Vacancies', icon: Building2 },
    { to: '/manager/scanner', label: 'Present / Absent & QR', icon: ClipboardCheck },
    { to: '/manager/services', label: 'Cleaning & Services', icon: Wrench },
    { to: '/manager/room-changes', label: 'Room Changes', icon: Repeat },
  ],
  sports_staff: [
    { to: '/sports', label: 'Sports Overview', icon: LayoutDashboard, end: true },
    { to: '/sports/courts', label: 'Court Schedules', icon: CalendarClock },
    { to: '/sports/bookings', label: 'Booking Queue', icon: Dumbbell },
    { to: '/sports/equipment', label: 'Equipment & Rentals', icon: Package },
  ],
};

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const navItems = user ? NAV_BY_ROLE[user.role] : [];

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    const handle = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await apiRequest<{ results: SearchResult[] }>(
          `/search?q=${encodeURIComponent(trimmed)}`
        );
        setSearchResults(res.results);
        setSearchOpen(true);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 240);

    return () => window.clearTimeout(handle);
  }, [searchQuery]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Portal navigation" className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 ${
                isActive
                  ? 'bg-pine-700 text-white'
                  : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}

      <div className="pt-3 mt-3 border-t border-borderc-light dark:border-borderc-dark">
        <NavLink
          to="/help"
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 ${
              isActive
                ? 'bg-pine-700 text-white'
                : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white'
            }`
          }
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          <span>Help &amp; FAQ</span>
        </NavLink>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas-light text-zinc-900 dark:bg-canvas-dark dark:text-zinc-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-pine-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <ScrollHelpers />

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-borderc-light bg-surface-light lg:flex dark:border-borderc-dark dark:bg-surface-dark">
          <div className="flex h-16 items-center gap-2.5 border-b border-borderc-light px-5 dark:border-borderc-dark">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-700 text-white">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white">
                CampusGrid
              </p>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {user?.role_name ?? 'Operations Portal'}
              </p>
            </div>
          </div>

          {renderNavLinks()}

          {user && (
            <div className="border-t border-borderc-light p-4 dark:border-borderc-dark">
              <div className="rounded-lg border border-borderc-light bg-canvas-light p-3 dark:border-borderc-dark dark:bg-canvas-dark">
                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {user.name}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {user.student_id ?? user.staff_id ?? user.email}
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-borderc-light bg-surface-light px-2.5 py-1.5 text-xs font-medium text-[#24132B] transition-colors hover:bg-pine-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-canvas-dark dark:text-orchid-100 dark:hover:bg-pine-800/50 dark:hover:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-zinc-950/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface-light shadow-xl dark:bg-surface-dark">
              <div className="flex h-16 items-center justify-between border-b border-borderc-light px-4 dark:border-borderc-dark">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-700 text-white">
                    <Shield className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-bold">CampusGrid</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavLinks(() => setMobileOpen(false))}
              {user && (
                <div className="border-t border-borderc-light p-4 dark:border-borderc-dark">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-borderc-light bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out ({user.name})</span>
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-30 border-b border-borderc-light bg-surface-light/95 backdrop-blur-sm dark:border-borderc-dark dark:bg-surface-dark/95">
            <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                  className="rounded-lg border border-borderc-light p-2 text-zinc-700 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 lg:hidden dark:border-borderc-dark dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold tracking-tight text-zinc-900 sm:text-lg dark:text-white">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="hidden truncate text-xs text-zinc-500 sm:block dark:text-zinc-400">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Role-Authorized Site Search */}
                <div ref={searchRef} className="relative w-44 sm:w-64 md:w-72">
                  <label htmlFor="site-search-input" className="sr-only">
                    Search authorized records
                  </label>
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="site-search-input"
                    type="search"
                    value={searchQuery}
                    onFocus={() => {
                      if (searchResults.length > 0) setSearchOpen(true);
                    }}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search authorized records..."
                    className="w-full rounded-lg border border-borderc-light bg-canvas-light py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-pine-600 focus:outline-none focus:ring-2 focus:ring-pine-600/20 dark:border-borderc-dark dark:bg-canvas-dark dark:text-zinc-100"
                  />

                  {searchOpen && searchQuery.trim().length >= 2 && (
                    <div
                      role="listbox"
                      aria-label="Search results"
                      className="absolute right-0 mt-1.5 max-h-80 w-80 overflow-y-auto rounded-xl border border-borderc-light bg-surface-light p-2 shadow-xl dark:border-borderc-dark dark:bg-surface-dark"
                    >
                      {searchLoading ? (
                        <p className="px-3 py-2 text-xs text-zinc-500">Searching...</p>
                      ) : searchResults.length === 0 ? (
                        <p className="px-3 py-2 text-xs text-zinc-500">
                          No matching authorized records found.
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {searchResults.map((item) => (
                            <li key={item.id}>
                              <Link
                                to={item.route}
                                onClick={() => {
                                  setSearchOpen(false);
                                  setSearchQuery('');
                                }}
                                className="block rounded-lg px-3 py-2 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:hover:bg-zinc-800"
                              >
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                                  {item.category}
                                </span>
                                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {item.subtitle}
                                </p>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print current view"
                  aria-label="Print current view"
                  className="hidden rounded-lg border border-borderc-light bg-surface-light p-2 text-[#24132B] transition-colors hover:bg-pine-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 sm:inline-flex dark:border-borderc-dark dark:bg-canvas-dark dark:text-orchid-100 dark:hover:bg-pine-800/50"
                >
                  <Printer className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="inline-flex rounded-lg border border-borderc-light bg-surface-light p-2 text-[#24132B] transition-colors hover:bg-pine-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-canvas-dark dark:text-orchid-100 dark:hover:bg-pine-800/50"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </header>

          <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>

      <FloatingSupport />
      <CookieBanner />
    </div>
  );
}
