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
  Receipt,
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
  icon: React.ReactNode;
}

const ROLE_NAV: Record<'user' | 'seller' | 'admin', NavItem[]> = {
  user: [
    { href: '/dashboard/user', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/user/orders', label: 'My Orders', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/user/wishlist', label: 'Wishlist', icon: <Heart className="h-4 w-4" /> },
    { href: '/dashboard/user/reviews', label: 'My Reviews', icon: <Star className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
    { href: '/dashboard/user/become-seller', label: 'Become a Seller', icon: <Store className="h-4 w-4" /> },
    { href: '/dashboard/user/profile', label: 'Profile Settings', icon: <Settings className="h-4 w-4" /> },
  ],
  seller: [
    { href: '/dashboard/seller', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/seller/listings', label: 'My Listings', icon: <Package className="h-4 w-4" /> },
    { href: '/dashboard/seller/listings/create', label: 'Create Listing', icon: <PlusCircle className="h-4 w-4" /> },
    { href: '/dashboard/seller/sales', label: 'My Sales', icon: <TrendingUp className="h-4 w-4" /> },
    { href: '/dashboard/seller/purchases', label: 'My Purchases', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/user/wishlist', label: 'Wishlist', icon: <Heart className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
    { href: '/dashboard/seller/profile', label: 'Store Profile', icon: <Settings className="h-4 w-4" /> },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Overview & Analytics', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/admin/users', label: 'Manage Users', icon: <Users className="h-4 w-4" /> },
    { href: '/dashboard/admin/sellers', label: 'Manage Sellers', icon: <Store className="h-4 w-4" /> },
    { href: '/dashboard/admin/listings', label: 'Manage Listings', icon: <Package className="h-4 w-4" /> },
    { href: '/dashboard/admin/categories', label: 'Categories', icon: <FolderTree className="h-4 w-4" /> },
    { href: '/dashboard/admin/orders', label: 'Orders & Refunds', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/admin/transactions', label: 'Transactions', icon: <CreditCard className="h-4 w-4" /> },
    { href: '/dashboard/admin/reviews', label: 'Manage Reviews', icon: <Star className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
  ],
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

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    router.replace('/');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[var(--sidebar)] px-4 py-5 text-[#A6BDB4]">
      <div className="px-2">
        <BrandLogo variant="dark" size="sm" />
        <div className="mt-2.5 inline-block rounded-md bg-[#6EE7B7]/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6EE7B7]">
          {effectiveRole === 'admin'
            ? 'Admin Dashboard'
            : effectiveRole === 'seller'
              ? 'Seller Dashboard'
              : 'Buyer Dashboard'}
        </div>
      </div>

      <nav className="mt-6 flex-1 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isExactRoot =
            item.href === '/dashboard/user' ||
            item.href === '/dashboard/seller' ||
            item.href === '/dashboard/admin';
          const active = isExactRoot
            ? pathname === item.href
            : item.href === '/dashboard/seller/listings'
              ? pathname === item.href || pathname.startsWith('/dashboard/seller/listings/') && !pathname.startsWith('/dashboard/seller/listings/create')
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                active
                  ? 'bg-[#136656] text-white dark:bg-[#32C2A2] dark:text-[#06211B]'
                  : 'text-[#A6BDB4] hover:bg-white/6 hover:text-white',
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#A6BDB4] hover:bg-white/6 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>

        <div className="flex items-center justify-between rounded-xl bg-white/5 p-3">
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-white">{user?.name}</div>
            <div className="truncate text-[11px] text-[#8AA69C]">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="rounded-lg p-1.5 text-[#FCA5A5] hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--band)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/50 lg:hidden">
          <div className="relative h-full w-64 shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
          <div className="flex-1" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[var(--ink)] sm:text-xl">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-[var(--muted)]">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {actions}
            <LanguageToggle compact className="hidden sm:inline-flex" />
            <ThemeToggle className="h-8 w-8" />
            <span className="hidden items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-text)] md:inline-flex">
              <Receipt className="h-3.5 w-3.5" />
              {user?.role?.toUpperCase()}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7">{children}</main>
      </div>
    </div>
  );
}
