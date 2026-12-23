'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PackageCheck,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, useScroll, useSpring } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { VerifiedAvatarMark, VerifiedPill } from './VerifiedBadge';
import { CommandSearchModal } from './CommandSearchModal';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import type { NotificationItem } from '@/types';
import type { MessageKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const NAV_ITEMS: { href: string; labelKey: MessageKey }[] = [
  { href: '/', labelKey: 'navHome' },
  { href: '/listings', labelKey: 'navBrowse' },
  { href: '/categories', labelKey: 'navCategories' },
  { href: '/about', labelKey: 'navAbout' },
  { href: '/contact', labelKey: 'navContact' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout, getDashboardPath } = useAuth();
  const { lang, t } = useLanguage();
  const { scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, { stiffness: 300, damping: 32, restDelta: 0.001 });

  const [searchQuery, setSearchQuery] = useState('');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const menuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const mobileNotifRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const activeNavHref =
    NAV_ITEMS.find((item) =>
      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href),
    )?.href || null;

  useEffect(() => {
    const measure = () => {
      const container = navRef.current;
      const el = activeNavHref ? navItemRefs.current[activeNavHref] : null;
      if (!container || !el) {
        setPillStyle((prev) => ({ ...prev, width: 0, ready: false }));
        return;
      }
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };

    measure();
    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [activeNavHref, lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        !(mobileMenuRef.current && mobileMenuRef.current.contains(target))
      ) {
        setMenuOpen(false);
      }
      if (
        notifRef.current &&
        !notifRef.current.contains(target) &&
        !(mobileNotifRef.current && mobileNotifRef.current.contains(target))
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDocClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDocClick);
    };
  }, []);

  const fetchNotifs = React.useCallback(() => {
    if (!user) return;
    apiFetch<{ success: boolean; data: { notifications: NotificationItem[]; unreadCount: number } }>(
      '/notifications',
    )
      .then((res) => {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    fetchNotifs();
    window.addEventListener('bechedaw:data-updated', fetchNotifs);
    window.addEventListener('bechedaw:sync-tick', fetchNotifs);
    return () => {
      window.removeEventListener('bechedaw:data-updated', fetchNotifs);
      window.removeEventListener('bechedaw:sync-tick', fetchNotifs);
    };
  }, [user, pathname, fetchNotifs]);

  // Also grab fresh notifications immediately when opening the bell dropdown
  useEffect(() => {
    if (notifOpen && user) fetchNotifs();
  }, [notifOpen, user, fetchNotifs]);

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    toast.success('Signed out successfully');
    router.replace('/');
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

  const handleNotificationClick = (n: NotificationItem) => {
    setNotifOpen(false);
    if (!n.isRead) {
      setNotifications((prev) =>
        prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      void apiFetch(`/notifications/${n._id}/read`, { method: 'PATCH' }).catch(() => {});
    }
    // Re-trigger deep-link scroll/highlight even if already on the same route
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('bechedaw:notif-navigate', { detail: n.link }));
    }, 120);
  };

  const dashboardHref = getDashboardPath();
  const ordersHref =
    user?.role === 'seller'
      ? '/dashboard/seller/purchases'
      : user?.role === 'admin'
        ? '/dashboard/admin/orders'
        : '/dashboard/user/orders';
  // Admins have no separate profile page — they manage their account via the shared profile form
  const profileHref =
    user?.role === 'seller' ? '/dashboard/seller/profile' : '/dashboard/user/profile';

  const formatNotifTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60_000);
    if (diffMin < 1) return lang === 'bn' ? 'এখনই' : 'Now';
    if (diffMin < 60) return lang === 'bn' ? `${diffMin} মি.` : `${diffMin}m`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return lang === 'bn' ? `${diffHr} ঘ.` : `${diffHr}h`;
    return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' });
  };

  const getNotifIcon = (type: string) => {
    const key = type.toLowerCase();
    if (key.includes('message') || key.includes('chat')) {
      return { icon: <MessageSquare className="h-3.5 w-3.5" />, cls: 'bg-[#E6F2EE] text-[#0D4B3F] dark:bg-[#15332C] dark:text-[#46D2B2]' };
    }
    if (key.includes('payment') || key.includes('paid') || key.includes('refund')) {
      return { icon: <CreditCard className="h-3.5 w-3.5" />, cls: 'bg-[#FFF5E0] text-[#7A4D00] dark:bg-[#312510] dark:text-[#F6CA70]' };
    }
    if (key.includes('review')) {
      return { icon: <Star className="h-3.5 w-3.5" />, cls: 'bg-[#FFF5E0] text-[#9A650A] dark:bg-[#312510] dark:text-[#F6CA70]' };
    }
    if (key.includes('order') || key.includes('ship') || key.includes('deliver')) {
      return { icon: <PackageCheck className="h-3.5 w-3.5" />, cls: 'bg-[#E6F4EF] text-[#136656] dark:bg-[#12332B] dark:text-[#5CE0C1]' };
    }
    return { icon: <Sparkles className="h-3.5 w-3.5" />, cls: 'bg-[var(--brand-soft)] text-[var(--brand-text)]' };
  };

  const renderNotifContent = (mobile = false) => (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-display text-xs font-extrabold uppercase tracking-[0.06em] text-[var(--ink)]">
            {t('navNotifications')}
          </span>
          {unreadCount > 0 && (
            <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--brand)] px-1.5 text-[10px] font-extrabold text-[var(--brand-ink)] tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--brand-text)] transition hover:brightness-95"
            >
              <CheckCheck className="h-3 w-3" />
              <span>{t('navMarkRead')}</span>
            </button>
          )}
          {mobile && (
            <button
              type="button"
              onClick={() => setNotifOpen(false)}
              aria-label="Close notifications"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className={cn('thin-scroll mt-2 space-y-1.5 overflow-y-auto overscroll-contain pr-0.5', mobile ? 'max-h-[62dvh]' : 'max-h-80')}>
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--surface-soft)] text-[var(--subtle)]">
              <Bell className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-[var(--muted)]">{t('navNoNotif')}</p>
          </div>
        ) : (
          notifications.slice(0, 10).map((n) => {
            const meta = getNotifIcon(n.type || n.title || '');
            const timeStr = formatNotifTime(n.createdAt);
            return (
              <Link
                key={n._id}
                href={n.link || dashboardHref}
                onClick={() => handleNotificationClick(n)}
                className={cn(
                  'group relative flex items-start gap-2.5 rounded-2xl border p-2.5 text-xs transition-all',
                  n.isRead
                    ? 'border-transparent hover:border-[var(--border-soft)] hover:bg-[var(--surface-soft)]'
                    : 'border-[var(--brand)]/18 bg-[var(--brand-soft)]/70 hover:bg-[var(--brand-soft)]',
                )}
              >
                <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs', meta.cls)}>
                  {meta.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold leading-snug text-[var(--ink)]">{n.title}</span>
                    {timeStr && (
                      <span className="shrink-0 text-[9.5px] font-semibold text-[var(--subtle)] tabular-nums">
                        {timeStr}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 leading-relaxed text-[var(--muted)]">
                    {n.message}
                  </p>
                </div>
                {!n.isRead && (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--brand)] shadow-[0_0_0_3px_var(--brand-soft)]" />
                )}
              </Link>
            );
          })
        )}
      </div>
    </>
  );

  const renderProfileMenuContent = () =>
    user ? (
      <>
        <div className="border-b border-[var(--border-soft)] px-3 py-2.5">
          <div className="truncate text-sm font-bold text-[var(--ink)]">{user.name}</div>
          <div className="truncate text-xs text-[var(--muted)]">{user.email}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-block rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--brand-text)]">
              {user.role}
              {user.role === 'seller' && user.sellerStatus ? ` · ${user.sellerStatus}` : ''}
            </span>
            {user.isIdentityVerified && <VerifiedPill variant="gold" size="xs" />}
          </div>
        </div>

        <div className="mt-1.5 space-y-0.5 text-sm">
          <Link
            href={dashboardHref}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)]"
          >
            <LayoutDashboard className="h-4 w-4 text-[var(--brand-text)]" />
            {t('navDashboard')}
          </Link>
          {user.role === 'seller' && (
            <Link
              href="/dashboard/seller/listings"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            >
              <Package className="h-4 w-4 text-[var(--brand-text)]" />
              {t('navMyListings')}
            </Link>
          )}
          <Link
            href={ordersHref}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)]"
          >
            <ShoppingBag className="h-4 w-4 text-[var(--brand-text)]" />
            {t('navMyOrders')}
          </Link>
          <Link
            href="/dashboard/messages"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)]"
          >
            <MessageSquare className="h-4 w-4 text-[var(--brand-text)]" />
            {t('navMessages')}
          </Link>
          <Link
            href={profileHref}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)]"
          >
            <Settings className="h-4 w-4 text-[var(--brand-text)]" />
            {t('navProfile')}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-[#D92D20] hover:bg-[#FEF3F2] dark:hover:bg-[#3A1714]"
          >
            <LogOut className="h-4 w-4" />
            {t('navLogout')}
          </button>
        </div>
      </>
    ) : null;

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 h-[62px] border-b border-[var(--border-soft)] bg-[var(--nav-bg)] backdrop-blur-xl lg:h-[74px]">
        <div className="mx-auto grid h-full max-w-[1260px] grid-cols-[1fr_auto] items-center gap-1 px-2 sm:gap-3 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-4 lg:px-8">
          {/* Left: Logo */}
          <div className="justify-self-start" data-navbar-brand-slot="true">
            <BrandLogo size="md" className="hidden lg:inline-flex" />
            <BrandLogo size="sm" className="inline-flex lg:hidden" />
          </div>

          {/* Center: Floating Pill Nav (Desktop) with horizontal-only train sliding pill */}
          <nav
            ref={navRef}
            className="relative hidden items-center gap-0.5 justify-self-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-1 lg:flex"
            aria-label="Primary Navigation"
          >
            {pillStyle.ready && (
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{ x: pillStyle.left - 4, width: pillStyle.width }}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-full bg-[var(--brand)] shadow-xs"
              />
            )}
            {NAV_ITEMS.map((item) => {
              const active = activeNavHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    navItemRefs.current[item.href] = el;
                  }}
                  className={cn(
                    'relative z-10 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors duration-150',
                    lang === 'bn' && 'text-[13.5px]',
                    active
                      ? 'text-[var(--brand-ink)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]',
                  )}
                >
                  <motion.span
                    whileHover={{ y: active ? 0 : -1 }}
                    whileTap={{ scale: 0.95 }}
                    className="inline-block"
                  >
                    {t(item.labelKey)}
                  </motion.span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Compact Search + Language + Theme + Auth/Profile */}
          <div className="flex items-center gap-1 justify-self-end sm:gap-2">
            {/* Compact Command Search Button (Desktop) */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden h-9 w-[144px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-[12.5px] text-[var(--subtle)] transition-colors hover:border-[var(--brand)] xl:flex cursor-pointer"
              aria-label="Open quick search"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t('navSearch')}</span>
              <span className="ml-auto rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-[1px] font-sans text-[9.5px] font-bold text-[var(--muted)]">
                ⌘K
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--ink)] hover:border-[var(--brand)] lg:flex xl:hidden cursor-pointer"
              aria-label="Open quick search"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Language Switcher EN | বাং */}
            <LanguageToggle compact className="lg:hidden" />
            <LanguageToggle className="hidden lg:inline-grid" />

            {/* Light / Dark Theme Toggle */}
            <ThemeToggle className="h-8 w-8 lg:h-9 lg:w-9" />

            {/* Auth State */}
            {isLoading ? (
              <div className="hidden h-9 w-24 animate-pulse rounded-full bg-[var(--surface-tint)] sm:block" />
            ) : !user ? (
              <div className="hidden items-center gap-2 lg:flex">
                <Link href="/login">
                  <Button variant="secondary" size="sm">
                    {t('navLogin')}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    {t('navRegister')}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-1.5">
                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((o) => !o);
                      setMenuOpen(false);
                      setMobileOpen(false);
                    }}
                    aria-label={t('navNotifications')}
                    className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--ink)] hover:border-[var(--brand)] lg:h-9 lg:w-9 cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terra)] px-1 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2.5 hidden w-[356px] rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-float)] backdrop-blur-xl sm:block">
                      {renderNotifContent(false)}
                    </div>
                  )}
                </div>

                {/* Profile Dropdown */}
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen((o) => !o);
                      setNotifOpen(false);
                      setMobileOpen(false);
                    }}
                    className="flex h-8 items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] py-0.5 pl-0.5 pr-1 text-xs font-bold text-[var(--ink)] hover:border-[var(--brand)] sm:h-9 sm:gap-1.5 sm:pl-1 sm:pr-2 cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      {user.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt={user.name}
                          className={`h-7 w-7 rounded-full object-cover ${
                            user.isIdentityVerified ? 'ring-2 ring-[#F2B142]' : ''
                          }`}
                        />
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand)] text-[10px] font-bold text-[var(--brand-ink)]">
                          {initials}
                        </span>
                      )}
                      {user.isIdentityVerified && (
                        <VerifiedAvatarMark size="sm" className="absolute -bottom-1 -right-1 h-3.5 w-3.5" />
                      )}
                    </div>
                    <span className="hidden max-w-[78px] truncate xl:inline">{user.name}</span>
                    <ChevronDown className="h-3 w-3 text-[var(--muted)] sm:h-3.5 sm:w-3.5" />
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 mt-2.5 hidden w-60 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-float)] sm:block">
                      {renderProfileMenuContent()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen((o) => !o);
                setNotifOpen(false);
                setMenuOpen(false);
              }}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--ink)] lg:hidden cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 pb-5 pt-4 shadow-xl lg:hidden">
            <form onSubmit={handleMobileSearch} className="mb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('heroPlaceholder')}
                  className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface-soft)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </form>

            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex w-full items-center justify-between gap-0.5 overflow-x-auto rounded-full border border-[#0D4B3F]/12 bg-[var(--surface-soft)] p-1 shadow-[0_2px_10px_rgba(13,75,63,0.06)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:border-white/12"
            >
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'shrink-0 whitespace-nowrap rounded-full px-2 py-2 text-center text-[11px] font-bold transition-all min-[390px]:px-2.5 min-[390px]:text-[11.5px] min-[420px]:flex-1 min-[420px]:px-3 min-[420px]:text-[12.5px]',
                      active
                        ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-sm'
                        : 'text-[var(--muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]',
                    )}
                  >
                    {t(item.labelKey)}
                  </Link>
                );
              })}
            </nav>

            {!user && (
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[var(--border-soft)] pt-4">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    {t('navLogin')}
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    {t('navRegister')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Whisper-thin emerald scroll progress hairline */}
        <motion.span
          aria-hidden="true"
          style={{ scaleX: progressScale }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[var(--brand)] via-[var(--brand)] to-[var(--honey)] opacity-85"
        />
      </header>

      {/* Mobile Notification Sheet (outside sticky backdrop-blur header so fixed positioning never clips!) */}
      {user && notifOpen && (
        <div className="sm:hidden">
          <div
            aria-hidden="true"
            onClick={() => setNotifOpen(false)}
            className="fixed inset-0 top-[62px] z-[60] bg-black/25 backdrop-blur-[2px]"
          />
          <div
            ref={mobileNotifRef}
            className="fixed inset-x-3 top-[70px] z-[70] mx-auto max-w-[396px] rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[0_24px_60px_-16px_rgba(10,36,28,0.34)] backdrop-blur-xl"
          >
            {renderNotifContent(true)}
          </div>
        </div>
      )}

      {/* Mobile Profile Menu Sheet (outside sticky backdrop-blur header for zero clipping!) */}
      {user && menuOpen && (
        <div className="sm:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 top-[62px] z-[60] bg-black/20 backdrop-blur-[1px]"
          />
          <div
            ref={mobileMenuRef}
            className="fixed inset-x-3 top-[70px] z-[70] mx-auto max-w-[340px] rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-[0_24px_60px_-16px_rgba(10,36,28,0.34)] backdrop-blur-xl"
          >
            {renderProfileMenuContent()}
          </div>
        </div>
      )}

      <CommandSearchModal open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}
