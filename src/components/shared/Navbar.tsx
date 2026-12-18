'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import type { NotificationItem } from '@/types';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/listings', label: 'Browse Listings' },
  { href: '/categories', label: 'Categories' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout, getDashboardPath } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    apiFetch<{ success: boolean; data: { notifications: NotificationItem[]; unreadCount: number } }>(
      '/notifications',
    )
      .then((res) => {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount);
      })
      .catch(() => {});
  }, [user, pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    toast.success('Signed out successfully');
    router.push('/');
  };

  const markAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'PATCH' });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const dashboardHref = getDashboardPath();
  const ordersHref =
    user?.role === 'seller'
      ? '/dashboard/seller/purchases'
      : user?.role === 'admin'
        ? '/dashboard/admin/orders'
        : '/dashboard/user/orders';
  const profileHref =
    user?.role === 'seller'
      ? '/dashboard/seller/profile'
      : user?.role === 'admin'
        ? '/dashboard/admin'
        : '/dashboard/user/profile';

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DFD4] bg-[#F7F5F0]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[74px] max-w-[1260px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo size="md" />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'text-sm transition-colors',
                  active
                    ? 'font-bold text-[#141917]'
                    : 'font-medium text-[#5B645F] hover:text-[#0E5A46]',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Search */}
        <form onSubmit={handleSearch} className="hidden max-w-xs flex-1 md:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B645F]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search phones, furniture, bikes..."
              className="h-10 w-full rounded-full border border-[#E4DFD4] bg-white pl-10 pr-4 text-sm text-[#141917] placeholder:text-[#7A847E] focus:border-[#0E5A46] focus:outline-none"
            />
          </div>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {isLoading ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-[#E9E4D9]" />
          ) : !user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login">
                <Button variant="secondary" size="sm">
                  Log in
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E4DFD4] bg-white text-[#141917] hover:bg-[#EFECE5] cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C85A28] px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E4DFD4] bg-white p-3 shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#EFECE5] pb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-[#141917]">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-semibold text-[#0E5A46] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#5B645F]">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <Link
                            key={n._id}
                            href={n.link || dashboardHref}
                            onClick={() => setNotifOpen(false)}
                            className={cn(
                              'block rounded-xl p-2.5 text-xs transition-colors',
                              n.isRead
                                ? 'hover:bg-[#F7F5F0]'
                                : 'bg-[#E6F2EE]/60 hover:bg-[#E6F2EE]',
                            )}
                          >
                            <div className="font-bold text-[#141917]">{n.title}</div>
                            <p className="mt-0.5 text-[#5B645F] line-clamp-2">{n.message}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-[#E4DFD4] bg-white py-1 pl-1.5 pr-3 text-sm font-semibold text-[#141917] hover:bg-[#EFECE5] cursor-pointer"
                >
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={user.name}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0E5A46] text-xs font-bold text-white">
                      {initials}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate sm:inline">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#5B645F]" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E4DFD4] bg-white p-2 shadow-xl">
                    <div className="border-b border-[#EFECE5] px-3 py-2.5">
                      <div className="truncate text-sm font-bold text-[#141917]">{user.name}</div>
                      <div className="truncate text-xs text-[#5B645F]">{user.email}</div>
                      <span className="mt-1 inline-block rounded-md bg-[#E6F2EE] px-2 py-0.5 text-[10px] font-bold uppercase text-[#0E5A46]">
                        {user.role}
                        {user.role === 'seller' && user.sellerStatus ? ` • ${user.sellerStatus}` : ''}
                      </span>
                    </div>

                    <div className="mt-1.5 space-y-0.5 text-sm">
                      <Link
                        href={dashboardHref}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[#141917] hover:bg-[#F7F5F0]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#0E5A46]" />
                        Dashboard
                      </Link>
                      {user.role === 'seller' && (
                        <Link
                          href="/dashboard/seller/listings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[#141917] hover:bg-[#F7F5F0]"
                        >
                          <Package className="h-4 w-4 text-[#0E5A46]" />
                          My Listings
                        </Link>
                      )}
                      <Link
                        href={ordersHref}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[#141917] hover:bg-[#F7F5F0]"
                      >
                        <ShoppingBag className="h-4 w-4 text-[#0E5A46]" />
                        My Orders
                      </Link>
                      <Link
                        href="/dashboard/messages"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[#141917] hover:bg-[#F7F5F0]"
                      >
                        <MessageSquare className="h-4 w-4 text-[#0E5A46]" />
                        Messages
                      </Link>
                      <Link
                        href={profileHref}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[#141917] hover:bg-[#F7F5F0]"
                      >
                        <Settings className="h-4 w-4 text-[#0E5A46]" />
                        Profile Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4DFD4] bg-white text-[#141917] lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E4DFD4] bg-white px-4 pb-5 pt-4 lg:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B645F]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pre-owned goods..."
                className="h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] pl-10 pr-4 text-sm"
              />
            </div>
          </form>

          <nav className="space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-[#141917] hover:bg-[#F7F5F0]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {!user && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#EFECE5] pt-4">
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="secondary" className="w-full">
                  Log in
                </Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
