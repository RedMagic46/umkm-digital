'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { ShoppingCart, User, LogOut, Search, Menu, X, Sun, Moon, Bell } from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import { useToast } from '@/components/Toast';

interface NavbarProps {
  user: {
    id: string;
    username: string;
    email: string;
    role: string;
  } | null;
  initialCartCount?: number;
}

export default function Navbar({ user, initialCartCount = 0 }: NavbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { toast } = useToast();
  
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const cartCount = initialCartCount;

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  // Handle dark mode toggle
  useEffect(() => {
    const isDark = document.body.classList.contains('dark-theme');
    setDarkMode(isDark);
  }, []);

  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/?search=${encodeURIComponent(search.trim())}`);
    } else {
      router.push('/');
    }
  };

  const handleLogout = async () => {
    const res = await logoutAction();
    if (res.success) {
      toast('Logout berhasil', 'success');
      router.push('/login');
      router.refresh();
    }
  };

  const getDashboardLink = () => {
    if (!user) return '/login';
    if (user.role === 'ADMIN') return '/dashboard-admin';
    if (user.role === 'SELLER') return '/dashboard-penjual';
    return '/dashboard-pembeli';
  };

  return (
    <nav className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          
          {/* Logo & Navigation Links */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
                UMKM Digital
              </span>
            </Link>
            
            <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
              <Link 
                href="/" 
                className={`transition-colors py-1.5 px-3 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                  pathname === '/' 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Home
              </Link>
              <Link 
                href="/#products" 
                className={`transition-colors py-1.5 px-3 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                  pathname.startsWith('/detail-produk') 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Product
              </Link>
              <Link 
                href={getDashboardLink()} 
                className={`transition-colors py-1.5 px-3 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                  pathname.startsWith('/dashboard') 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Dashboard
              </Link>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md relative">
            <input
              type="text"
              placeholder="Cari produk lokal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-full py-2 pl-4 pr-10 text-sm focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
            />
            <button type="submit" className="absolute right-3 top-2.5 text-slate-400 hover:text-emerald-500 cursor-pointer">
              <Search className="h-4.5 w-4.5" />
            </button>
          </form>

          {/* Actions & Profile */}
          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              {darkMode ? <Sun className="h-5 w-5 text-amber-500" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Cart Icon (Customer only or guest) */}
            {(!user || user.role === 'CUSTOMER') && (
              <Link
                href="/keranjang"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative cursor-pointer"
              >
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* Notifications */}
            {user && (
              <Link
                href="/notifikasi"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative cursor-pointer"
              >
                <Bell className="h-5 w-5" />
              </Link>
            )}

            {/* User Dropdown */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <div className="h-7 w-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-semibold uppercase">
                    {user.username.substring(0, 2)}
                  </div>
                  <span className="hidden sm:inline text-xs font-medium pr-1">@{user.username}</span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden py-1 animate-scale-in">
                    <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">{user.role}</p>
                      <p className="text-xs truncate">{user.email}</p>
                    </div>
                    <Link
                      href={getDashboardLink()}
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <User className="h-4 w-4" />
                      Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-xs text-left text-rose-600 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-600 px-3 py-2 cursor-pointer"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-full cursor-pointer"
                >
                  Daftar
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 px-4 space-y-3">
          {/* Mobile Navigation Links */}
          <div className="flex flex-col gap-1 py-2 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold">
            <Link 
              href="/" 
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center px-3 py-2 rounded-lg transition ${
                pathname === '/' 
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30' 
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Home
            </Link>
            <Link 
              href="/#products" 
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center px-3 py-2 rounded-lg transition ${
                pathname.startsWith('/detail-produk') 
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30' 
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Product
            </Link>
            <Link 
              href={getDashboardLink()} 
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center px-3 py-2 rounded-lg transition ${
                pathname.startsWith('/dashboard') 
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30' 
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Dashboard
            </Link>
          </div>

          {/* Mobile Search */}
          <form onSubmit={handleSearchSubmit} className="relative flex">
            <input
              type="text"
              placeholder="Cari produk lokal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-full py-2 pl-4 pr-10 text-sm focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
            />
            <button type="submit" className="absolute right-3 top-2.5 text-slate-400 hover:text-emerald-500 cursor-pointer">
              <Search className="h-4.5 w-4.5" />
            </button>
          </form>

          {/* Mobile Auth Actions */}
          {!user && (
            <div className="flex gap-2">
              <Link
                href="/login"
                onClick={() => setIsMenuOpen(false)}
                className="flex-1 text-center text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 py-2 rounded-full cursor-pointer"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                onClick={() => setIsMenuOpen(false)}
                className="flex-1 text-center text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-full cursor-pointer"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
