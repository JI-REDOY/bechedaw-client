'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  Flag,
  FolderTree,
  Handshake,
  Heart,
  LayoutDashboard,
  LifeBuoy,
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
import { VerifiedAvatarMark } from '@/components/shared/VerifiedBadge';
import { useAuth } from '@/components/providers/AuthProvider';
import { isLiveSocketConnected } from '@/components/providers/LiveSyncBridge';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { UserRole } from '@/types';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';

// Module-level badge cache so switching dashboard routes NEVER flashes badges to 0
let cachedBadges: Record<string, number> = {};
let cachedBadgesUserId: string | null = null;
let cachedBadgesFetchedAt = 0;

function clearDashboardLiveState() {
  cachedBadges = {};
  cachedBadgesUserId = null;
  cachedBadgesFetchedAt = 0;
}

interface NavItem {
  href: string;
  label: string;
  labelBn: string;
  shortLabel?: string;
  shortLabelBn?: string;
  icon: React.ReactNode;
}

const ROLE_NAV: Record<'user' | 'seller' | 'admin', NavItem[]> = {
  user: [
    { href: '/dashboard/user', label: 'Overview', labelBn: 'সারসংক্ষেপ', shortLabel: 'Home', shortLabelBn: 'হোম', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/user/orders', label: 'My Orders', labelBn: 'আমার অর্ডার', shortLabel: 'Orders', shortLabelBn: 'অর্ডার', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/user/offers', label: 'My Offers', labelBn: 'আমার অফার', shortLabel: 'Offers', shortLabelBn: 'অফার', icon: <Handshake className="h-4 w-4" /> },
    { href: '/dashboard/user/wishlist', label: 'Wishlist', labelBn: 'উইশলিস্ট', shortLabel: 'Saved', shortLabelBn: 'সেভড', icon: <Heart className="h-4 w-4" /> },
    { href: '/dashboard/user/reviews', label: 'My Reviews', labelBn: 'আমার রিভিউ', shortLabel: 'Reviews', shortLabelBn: 'রিভিউ', icon: <Star className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', labelBn: 'মেসেজ', shortLabel: 'Chat', shortLabelBn: 'চ্যাট', icon: <MessageSquare className="h-4 w-4" /> },
    { href: '/dashboard/user/support', label: 'My Support', labelBn: 'সাপোর্ট টিকেট', shortLabel: 'Support', shortLabelBn: 'সাপোর্ট', icon: <LifeBuoy className="h-4 w-4" /> },
    { href: '/dashboard/user/become-seller', label: 'Become a Seller', labelBn: 'সেলার হোন', shortLabel: 'Sell', shortLabelBn: 'বিক্রি', icon: <Store className="h-4 w-4" /> },
    { href: '/dashboard/user/profile', label: 'Profile Settings', labelBn: 'প্রোফাইল সেটিংস', shortLabel: 'Profile', shortLabelBn: 'প্রোফাইল', icon: <Settings className="h-4 w-4" /> },
  ],
  seller: [
    { href: '/dashboard/seller', label: 'Overview', labelBn: 'সারসংক্ষেপ', shortLabel: 'Home', shortLabelBn: 'হোম', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/seller/listings', label: 'My Listings', labelBn: 'আমার লিস্টিং', shortLabel: 'Items', shortLabelBn: 'পণ্য', icon: <Package className="h-4 w-4" /> },
    { href: '/dashboard/seller/listings/create', label: 'Create Listing', labelBn: 'নতুন লিস্টিং', shortLabel: 'New', shortLabelBn: 'নতুন', icon: <PlusCircle className="h-4 w-4" /> },
    { href: '/dashboard/seller/sales', label: 'My Sales', labelBn: 'আমার বিক্রি', shortLabel: 'Sales', shortLabelBn: 'বিক্রি', icon: <TrendingUp className="h-4 w-4" /> },
    { href: '/dashboard/seller/offers', label: 'Buyer Offers', labelBn: 'বায়ার অফার', shortLabel: 'Offers', shortLabelBn: 'অফার', icon: <Handshake className="h-4 w-4" /> },
    { href: '/dashboard/seller/purchases', label: 'My Purchases', labelBn: 'আমার ক্রয়', shortLabel: 'Orders', shortLabelBn: 'অর্ডার', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/user/wishlist', label: 'Wishlist', labelBn: 'উইশলিস্ট', shortLabel: 'Saved', shortLabelBn: 'সেভড', icon: <Heart className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', labelBn: 'মেসেজ', shortLabel: 'Chat', shortLabelBn: 'চ্যাট', icon: <MessageSquare className="h-4 w-4" /> },
    { href: '/dashboard/user/support', label: 'My Support', labelBn: 'সাপোর্ট টিকেট', shortLabel: 'Support', shortLabelBn: 'সাপোর্ট', icon: <LifeBuoy className="h-4 w-4" /> },
    { href: '/dashboard/seller/profile', label: 'Store Profile', labelBn: 'স্টোর প্রোফাইল', shortLabel: 'Store', shortLabelBn: 'স্টোর', icon: <Settings className="h-4 w-4" /> },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Overview & Analytics', labelBn: 'সারসংক্ষেপ ও অ্যানালিটিক্স', shortLabel: 'Home', shortLabelBn: 'হোম', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/dashboard/admin/users', label: 'Manage Users', labelBn: 'ইউজার পরিচালনা', shortLabel: 'Users', shortLabelBn: 'ইউজার', icon: <Users className="h-4 w-4" /> },
    { href: '/dashboard/admin/sellers', label: 'Manage Sellers', labelBn: 'সেলার পরিচালনা', shortLabel: 'Sellers', shortLabelBn: 'সেলার', icon: <Store className="h-4 w-4" /> },
    { href: '/dashboard/admin/listings', label: 'Manage Listings', labelBn: 'লিস্টিং পরিচালনা', shortLabel: 'Items', shortLabelBn: 'পণ্য', icon: <Package className="h-4 w-4" /> },
    { href: '/dashboard/admin/reports', label: 'Reported Items', labelBn: 'রিপোর্ট কিউ', shortLabel: 'Reports', shortLabelBn: 'রিপোর্ট', icon: <Flag className="h-4 w-4" /> },
    { href: '/dashboard/admin/categories', label: 'Categories', labelBn: 'ক্যাটাগরি', shortLabel: 'Cats', shortLabelBn: 'ক্যাটাগরি', icon: <FolderTree className="h-4 w-4" /> },
    { href: '/dashboard/admin/orders', label: 'Orders & Refunds', labelBn: 'অর্ডার ও রিফান্ড', shortLabel: 'Orders', shortLabelBn: 'অর্ডার', icon: <ShoppingBag className="h-4 w-4" /> },
    { href: '/dashboard/admin/transactions', label: 'Transactions', labelBn: 'লেনদেন', shortLabel: 'Txns', shortLabelBn: 'লেনদেন', icon: <CreditCard className="h-4 w-4" /> },
    { href: '/dashboard/admin/reviews', label: 'Manage Reviews', labelBn: 'রিভিউ পরিচালনা', shortLabel: 'Reviews', shortLabelBn: 'রিভিউ', icon: <Star className="h-4 w-4" /> },
    { href: '/dashboard/admin/support', label: 'Support Inbox', labelBn: 'সাপোর্ট ইনবক্স', shortLabel: 'Support', shortLabelBn: 'সাপোর্ট', icon: <LifeBuoy className="h-4 w-4" /> },
    { href: '/dashboard/messages', label: 'Messages', labelBn: 'মেসেজ', shortLabel: 'Chat', shortLabelBn: 'চ্যাট', icon: <MessageSquare className="h-4 w-4" /> },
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
  const { lang, tr } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges] = useState<Record<string, number>>(() =>
    user?._id && cachedBadgesUserId === user._id ? cachedBadges : {},
  );
  const [liveConnected, setLiveConnected] = useState<boolean>(() => isLiveSocketConnected());

  // Load unified sidebar badges (using instant cache!) & subscribe to global LiveSyncBridge events
  useEffect(() => {
    if (!user?._id) {
      clearDashboardLiveState();
      setBadges({});
      setLiveConnected(false);
      return;
    }

    const userId = user._id;
    let cancelled = false;
    setLiveConnected(isLiveSocketConnected());

    if (cachedBadgesUserId === userId) {
      setBadges(cachedBadges);
    } else {
      cachedBadges = {};
      cachedBadgesUserId = userId;
      cachedBadgesFetchedAt = 0;
      setBadges({});
    }

    const loadBadges = (force = false) => {
      if (!force && Date.now() - cachedBadgesFetchedAt < 1200) return;
      cachedBadgesFetchedAt = Date.now();
      apiFetch<{ success: boolean; data: Record<string, number> }>('/analytics/sidebar-badges')
        .then((res) => {
          if (res.data && typeof res.data === 'object' && cachedBadgesUserId === userId) {
            cachedBadges = res.data;
            if (!cancelled) setBadges(res.data);
          }
        })
        .catch(() => undefined);
    };

    loadBadges(false);

    const onChatCustom = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === 'number' && cachedBadgesUserId === userId) {
        cachedBadges = { ...cachedBadges, '/dashboard/messages': detail };
        if (!cancelled) setBadges(cachedBadges);
      }
    };
    const onLiveUpdate = () => loadBadges(true);
    const onLiveStatus = (e: Event) => {
      const connected = Boolean((e as CustomEvent<boolean>).detail);
      if (!cancelled) setLiveConnected(connected);
    };

    window.addEventListener('bechedaw:chat-unread', onChatCustom);
    window.addEventListener('bechedaw:data-updated', onLiveUpdate);
    window.addEventListener('bechedaw:sync-tick', onLiveUpdate);
    window.addEventListener('bechedaw:live-status', onLiveStatus);

    return () => {
      cancelled = true;
      window.removeEventListener('bechedaw:chat-unread', onChatCustom);
      window.removeEventListener('bechedaw:data-updated', onLiveUpdate);
      window.removeEventListener('bechedaw:sync-tick', onLiveUpdate);
      window.removeEventListener('bechedaw:live-status', onLiveStatus);
    };
  }, [user?._id]);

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
  const mobileHiddenBadgeTotal = navItems
    .filter((item) => !MOBILE_TABS[effectiveRole].includes(item.href))
    .reduce((sum, item) => sum + (badges[item.href] || 0), 0);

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
    clearDashboardLiveState();
    await logout();
    toast.success(tr('Logged out', 'লগআউট সম্পন্ন হয়েছে'));
    router.replace('/');
  };

  const roleText =
    user?.role === 'admin'
      ? tr('Admin', 'অ্যাডমিন')
      : user?.role === 'seller'
        ? tr('Seller', 'সেলার')
        : tr('Buyer', 'ক্রেতা');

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
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#32C2A2]/25 bg-[#32C2A2]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#5CE0C1]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
            {effectiveRole === 'admin'
              ? tr('Admin Workspace', 'অ্যাডমিন ওয়ার্কস্পেস')
              : effectiveRole === 'seller'
                ? tr('Seller Workspace', 'সেলার ওয়ার্কস্পেস')
                : tr('Buyer Workspace', 'ক্রেতা ওয়ার্কস্পেস')}
          </div>
          {liveConnected && (
            <span
              title={tr('Real-time live updates active', 'লাইভ অটো-আপডেট চালু')}
              className="inline-flex items-center gap-1 text-[9.5px] font-bold text-[#5CE0C1]"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#32C2A2] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#46D2B2]" />
              </span>
              {tr('LIVE', 'লাইভ')}
            </span>
          )}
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
              <span className="flex-1 truncate">{lang === 'bn' ? item.labelBn : item.label}</span>
              {(badges[item.href] || 0) > 0 && (
                <span
                  className={cn(
                    'inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold tabular-nums shadow-xs',
                    active
                      ? 'bg-[#06211B] text-[#5CE0C1]'
                      : 'bg-[#F2B142] text-[#2B1C03]',
                  )}
                >
                  {badges[item.href] > 99 ? '99+' : badges[item.href]}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
        <div className="flex items-center justify-between px-2 lg:hidden">
          <span className="text-[11px] font-bold text-[#A9C4BC]">{tr('Language', 'ভাষা')}</span>
          <LanguageToggle compact />
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#A9C4BC] transition-colors hover:bg-white/[0.07] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {tr('Back to Marketplace', 'মার্কেটপ্লেসে ফিরুন')}
        </Link>

        <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5">
          <div className="relative shrink-0">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                className={`h-8 w-8 rounded-full object-cover ${
                  user?.isIdentityVerified ? 'border-2 border-[#F2B142]' : 'border border-white/20'
                }`}
              />
            ) : (
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full bg-[#F2B142] text-[11px] font-extrabold text-[#2B1C03] ${
                  user?.isIdentityVerified ? 'ring-2 ring-[#32C2A2]' : ''
                }`}
              >
                {initials}
              </span>
            )}
            {user?.isIdentityVerified && (
              <VerifiedAvatarMark size="sm" className="absolute -bottom-1 -right-1 border-[#0D1F1B]" />
            )}
          </div>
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
              {roleText}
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
                  'relative flex h-7 w-10 items-center justify-center rounded-full transition-colors',
                  active && 'bg-[var(--brand-soft)]',
                )}
              >
                {item.icon}
                {(badges[item.href] || 0) > 0 && (
                  <span className="absolute -top-0.5 right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F2B142] px-1 text-[9px] font-extrabold text-[#2B1C03] tabular-nums ring-2 ring-[var(--surface)]">
                    {badges[item.href] > 9 ? '9+' : badges[item.href]}
                  </span>
                )}
              </span>
              <span className="truncate">
                {lang === 'bn'
                  ? item.shortLabelBn || item.labelBn
                  : item.shortLabel || item.label}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-[var(--muted)] cursor-pointer"
        >
          <span className="relative flex h-7 w-10 items-center justify-center rounded-full">
            <Menu className="h-4 w-4" />
            {mobileHiddenBadgeTotal > 0 && (
              <span className="absolute -top-0.5 right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F2B142] px-1 text-[9px] font-extrabold text-[#2B1C03] tabular-nums ring-2 ring-[var(--surface)]">
                {mobileHiddenBadgeTotal > 9 ? '9+' : mobileHiddenBadgeTotal}
              </span>
            )}
          </span>
          <span>{tr('More', 'আরও')}</span>
        </button>
      </nav>
    </div>
  );
}
