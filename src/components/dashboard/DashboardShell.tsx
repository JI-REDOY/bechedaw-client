'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  FolderTree,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PlusCircle,
  Settings,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { RouteGuard } from '@/components/shared/RouteGuard';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageToggle } from '@/components/shared/LanguageToggle';
import { useAuth } from '@/components/providers/AuthProvider';
import type { UserRole } from '@/types';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
}

const ROLE_NAV: Record<'user' | 'seller' | 'admin', NavItem[]> = {
  user: [
    { href: '/dashboard/user', label: 'Overview', shortLabel: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/user/orders', label: 'My Orders', shortLabel: 'Orders', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/user/wishlist', label: 'Wishlist', shortLabel: 'Saved', icon: <Heart className="h-4 w-4" /> },
    { href: '/dashboard/user/reviews', label: 'My Reviews', shortLabel: 'Reviews', icon: <Star className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', shortLabel: 'Chat', icon: <MessageSquare className="h-4 w-4" /> },
    { href: '/dashboard/user/become-seller', label: 'Become a Seller', shortLabel: 'Sell', icon: <Store className="h-4 w-4" /> },
    { href: '/dashboard/user/profile', label: 'Profile Settings', shortLabel: 'Profile', icon: <Settings className="h-4 w-4" /> },
  ],
  seller: [
    { href: '/dashboard/seller', label: 'Overview', shortLabel: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/seller/listings', label: 'My Listings', shortLabel: 'Items', icon: <Package className="h-4 w-4" /> },
    { href: '/dashboard/seller/listings/create', label: 'Create Listing', shortLabel: 'New', icon: <PlusCircle className="h-4 w-4" /> },
    { href: '/dashboard/seller/sales', label: 'My Sales', shortLabel: 'Sales', icon: <TrendingUp className="h-4 w-4" /> },
    { href: '/dashboard/seller/purchases', label: 'My Purchases', shortLabel: 'Orders', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/user/wishlist', label: 'Wishlist', shortLabel: 'Saved', icon: <Heart className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', shortLabel: 'Chat', icon: <MessageSquare className="h-4 w-4" /> },
    { href: '/dashboard/seller/profile', label: 'Store Profile', shortLabel: 'Store', icon: <Settings className="h-4 w-4" /> },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Overview & Analytics', shortLabel: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/admin/users', label: 'Manage Users', shortLabel: 'Users', icon: <Users className="h-4 w-4" /> },
    { href: '/dashboard/admin/sellers', label: 'Manage Sellers', shortLabel: 'Sellers', icon: <Store className="h-4 w-4" /> },
    { href: '/dashboard/admin/listings', label: 'Manage Listings', shortLabel: 'Items', icon: <Package className="h-4 w-4" /> },
    { href: '/dashboard/admin/categories', label: 'Categories', shortLabel: 'Cats', icon: <FolderTree className="h-4 w-4" /> },
    { href: '/dashboard/admin/orders', label: 'Orders & Refunds', shortLabel: 'Orders', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/admin/transactions', label: 'Transactions', shortLabel: 'Txns', icon: <CreditCard className="h-4 w-4" /> },
    { href: '/dashboard/admin/reviews', label: 'Manage Reviews', shortLabel: 'Reviews', icon: <Star className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', shortLabel: 'Chat', icon: <MessageSquare className="h-4 w-4" /> },
  ],
};

const MOBILE_TABS: Record<'user' | 'seller' | 'admin', string[]> = {
  user: ['/dashboard/user', '/dashboard/user/orders', '/dashboard/user/wishlist', '/dashboard/messages'],
  seller: ['/dashboard/seller', '/dashboard/seller/listings', '/dashboard/seller/listings/create', '/dashboard/seller/sales'],
  admin: ['/dashboard/admin', '/dashboard/admin/listings', '/dashboard/admin/sellers', '/dashboard/admin/orders'],
};

interface DashboardShellProps {
  roleScope: 'user' | 'seller' | 'admin' | 'any';
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  roleScope,
  title,
  subtitle,
  actions,
  children,
}: DashboardShellProps) {
  const allowedRoles: UserRole[] | undefined =
    roleScope === 'any'
      ? undefined
      : roleScope === 'user'
        ? ['user', 'seller', 'admin']
        : roleScope === 'seller'
          ? ['seller', 'admin']
          : ['admin'];

  return (
    <RouteGuard allowedRoles={allowedRoles}>
      <DashboardShellInner
        roleScope={roleScope}
        title={title}
        subtitle={subtitle}
        actions={actions}
      >
        {children}
      </DashboardShellInner>
    </RouteGuard>
  );
}

function DashboardShellInner({
  roleScope,
  title,
  subtitle,
  actions,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const effectiveRole: 'user' | 'seller' | 'admin' =
    user?.role === 'admin'
      ? 'admin'
      : user?.role === 'seller'
        ? 'seller'
        : roleScope !== 'any'
          ? roleScope
          : 'user';

  const navItems = ROLE_NAV[effectiveRole];
  const mobileQuickItems = navItems.filter((item) =>
    MOBILE_TABS[effectiveRole].includes(item.href),
  );

  const isItemActive = (href: string) => {
    const isExactRoot =
      href === '/dashboard/user' ||
      href === '/dashboard/seller' ||
      href === '/dashboard/admin';
    if (isExactRoot) return pathname === href;
    if (href === '/dashboard/seller/listings') {
      return (
        pathname === href ||
        (pathname.startsWith('/dashboard/seller/listings/') &&
          !pathname.startsWith('/dashboard/seller/listings/create'))
      );
    }
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    router.replace('/');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div className="panel-forest flex h-full flex-col px-3.5 py-5 text-[#A9C4BC]">
      <div className="px-2">
        <BrandLogo variant="dark" size="sm" />
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#32C2A2]/25 bg-[#32C2A2]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#5CE0C1]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
          {effectiveRole === 'admin'
            ? 'Admin Workspace'
            : effectiveRole === 'seller'
              ? 'Seller Workspace'
              : 'Buyer Workspace'}
        </div>
      </div>

      <nav className="thin-scroll mt-5 flex-1 space-y-1 overflow-y-auto pr-0.5">
        {navItems.map((item) => {
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all duration-150',
                active
                  ? 'bg-[#32C2A2] text-[#06211B] shadow-sm'
                  : 'text-[#A9C4BC] hover:bg-white/[0.07] hover:text-white',
              )}
            >
              <span className={active ? 'text-[#06211B]' : 'text-[#5CE0C1]/85'}>{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#A9C4BC] transition-colors hover:bg-white/[0.07] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Marketplace
        </Link>

        <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5">
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.name}
              className="h-8 w-8 shrink-0 rounded-full border border-white/20 object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2B142] text-[11px] font-extrabold text-[#2B1C03]">
              {initials}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-white">{user?.name}</div>
            <div className="truncate text-[10.5px] text-[#8AA69C]">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
            className="shrink-0 rounded-lg p-1.5 text-[#FCA5A5] transition-colors hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--band)] lg:h-screen lg:overflow-hidden">
      {/* Desktop Sidebar — rock-solid full-height pinned */}
      <aside className="hidden w-[248px] shrink-0 lg:block">
        <div className="h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/55 backdrop-blur-[2px] lg:hidden">
          <div className="relative h-full w-[264px] shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-4 z-10 rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </div>
          <div className="flex-1" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-hidden">
        <header className="sticky top-0 z-30 flex min-h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-soft)] bg-[var(--nav-bg)] px-4 py-2.5 backdrop-blur-xl sm:px-6 lg:h-[64px]">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--ink)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display truncate text-[16px] font-extrabold tracking-tight text-[var(--ink)] sm:text-[19px]">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-[11.5px] text-[var(--muted)] sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <LanguageToggle compact className="hidden sm:inline-grid" />
            <ThemeToggle className="h-8 w-8" />
            <span className="hidden items-center gap-1.5 rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-[var(--brand-text)] md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--honey)]" />
              {user?.role}
            </span>
          </div>
        </header>

        <main className="thin-scroll flex-1 p-3.5 pb-20 sm:p-5 sm:pb-20 lg:min-h-0 lg:overflow-y-auto lg:p-5">
          {children}
        </main>
      </div>

      {/* Sleek Mobile Bottom App Tab Bar */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border)] bg-[var(--nav-bg)] px-1 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden"
      >
        {mobileQuickItems.map((item) => {
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition-colors',
                active ? 'text-[var(--brand-text)]' : 'text-[var(--muted)]',
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-10 items-center justify-center rounded-full transition-colors',
                  active && 'bg-[var(--brand-soft)]',
                )}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.shortLabel || item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-[var(--muted)] cursor-pointer"
        >
          <span className="flex h-7 w-10 items-center justify-center rounded-full">
            <Menu className="h-4 w-4" />
          </span>
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
