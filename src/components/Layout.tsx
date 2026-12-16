'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  FiGrid,
  FiBox,
  FiTag,
  FiLogOut,
  FiSun,
  FiMoon,
  FiMenu,
  FiX,
  FiDatabase,
  FiCheckCircle,
  FiTruck,
  FiShoppingCart,
  FiDollarSign,
  FiActivity,
  FiBarChart2,
  FiUsers,
} from 'react-icons/fi';
import { MdOutlineWarehouse } from 'react-icons/md';
import toast from 'react-hot-toast';

interface LayoutProps {
  children: ReactNode;
}

const navItems: { href: string; label: string; icon: any; adminOnly?: boolean }[] = [
  { href: '/', label: 'Overview & Dashboard', icon: FiGrid },
  { href: '/products', label: 'Inventory Items', icon: FiBox },
  { href: '/categories', label: 'Item Categories', icon: FiTag },
  { href: '/employees', label: 'Employee Management', icon: FiUsers, adminOnly: true },
  { href: '/suppliers', label: 'Suppliers', icon: FiTruck },
  { href: '/purchases', label: 'Purchases', icon: FiShoppingCart },
  { href: '/sales', label: 'Sales', icon: FiDollarSign },
  { href: '/activity-logs', label: 'Activity Logs', icon: FiActivity },
  { href: '/reports', label: 'Advanced Reports', icon: FiBarChart2, adminOnly: true },
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, loading, token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Restore the user's saved theme preference without overriding it.
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const shouldUseDark = savedTheme === 'dark';
    setDarkMode(shouldUseDark);
    document.documentElement.classList.toggle('dark', shouldUseDark);
  }, []);

  const toggleDarkMode = () => {
    const nextDarkMode = !darkMode;
    setDarkMode(nextDarkMode);
    document.documentElement.classList.toggle('dark', nextDarkMode);
    localStorage.setItem('theme', nextDarkMode ? 'dark' : 'light');
  };

  // Redirect to login if unauthenticated
  useEffect(() => {
    if (!loading && !user && pathname !== '/login' && pathname !== '/register') {
      router.push('/login');
    }
  }, [user, loading, pathname, router]);

  const handleSeedData = async () => {
    if (!confirm('This will replace all existing inventory data (products, categories, stock history) with demo samples. Your user accounts will NOT be affected. Continue?')) {
      return;
    }
    setSeeding(true);
    try {
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/seed', { method: 'POST', headers });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Database seeded with demo inventory data!');
        window.location.reload();
      } else {
        toast.error(data.message || 'Seeding failed');
      }
    } catch (err: any) {
      toast.error('Failed to trigger database seed');
    } finally {
      setSeeding(false);
    }
  };

  // Skip layout wrapper on auth pages
  if (pathname === '/login' || pathname === '/register') {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Loading StockPilot System...
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      {/* Sidebar */}
      <aside
        className={`fixed z-30 inset-y-0 left-0 w-64 transform bg-white text-slate-700 border-r border-[#E2E8F0] transition-transform duration-200 ease-in-out md:static md:translate-x-0 flex flex-col justify-between ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Logo Brand Header */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-[#E2E8F0] bg-white">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-brand-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                <MdOutlineWarehouse className="text-xl" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-[#0F172A] block leading-none">
                  Inventory
                </span>
                {/* <span className="text-[10px] text-[#64748B] font-mono uppercase tracking-wider block mt-0.5">
                  Inventory OS v2.0
                </span> */}
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-500 hover:text-slate-900 p-1"
            >
              <FiX className="text-xl" />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="px-3 py-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] px-3 mb-2">
              Core Management
            </div>
            <nav className="space-y-1">
              {navItems.filter((item) => !item.adminOnly || user?.role === 'admin').map(({ href, label, icon: Icon }) => {
                const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-semibold tracking-wide transition-colors ${
                      isActive
                        ? 'bg-[#1E3A8A] text-white font-bold'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="text-base shrink-0" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Quick Seed Action — Admin Only */}
          {/* {user?.role === 'admin' && (
          <div className="px-3 mt-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] px-3 mb-2">
              Admin Utilities
            </div>
            <button
              onClick={handleSeedData}
              disabled={seeding}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold text-[#475569] hover:text-[#1E3A8A] hover:bg-slate-50 transition-colors border border-dashed border-[#CBD5E1]"
            >
              <FiDatabase className="text-base shrink-0" />
              <span>{seeding ? 'Seeding...' : 'Seed Sample Data'}</span>
            </button>
          </div>
          )} */}
        </div>

        {/* User Status Footer */}
        <div className="p-4 border-t border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-700"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-brand-700 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                  {user?.name?.[0] || 'U'}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0F172A] truncate leading-tight">{user?.name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      user?.role === 'admin' ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  <span className="text-[10px] text-[#64748B] uppercase tracking-wider font-mono">
                    {user?.role}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
            >
              <FiLogOut className="text-base" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 z-20 md:hidden backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 flex items-center justify-between px-4 md:px-8 border-b border-[#E2E8F0] bg-white z-10 shrink-0">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              onClick={() => setSidebarOpen(true)}
            >
              <FiMenu className="text-xl" />
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="uppercase tracking-wider font-semibold text-slate-700 dark:text-slate-300">
                Operations
              </span>
              <span>/</span>
              <span className="text-brand-600 dark:text-brand-400 font-semibold">
                {pathname === '/'
                  ? 'Dashboard Overview'
                  : pathname === '/products'
                  ? 'Inventory Master'
                  : pathname.split('/').filter(Boolean).join(' / ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {darkMode ? <FiSun className="text-base" /> : <FiMoon className="text-base" />}
              <span className="hidden sm:inline">{darkMode ? 'Light mode' : 'Dark mode'}</span>
            </button>

            {/* Logout Button */}
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 transition-all"
            >
              <FiLogOut className="text-sm" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-[#F8FAFC]">
          <div className="max-w-[1440px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
