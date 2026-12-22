'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  Compass,
  Copy,
  Flame,
  HelpCircle,
  Maximize2,
  Minimize2,
  Navigation,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatBDTLocale, toBanglaDigits, translateCondition, translateLocation } from '@/lib/i18n';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface AiListingRec {
  id: string;
  title: string;
  price: number;
  previousPrice?: number;
  discountPct?: number;
  condition: string;
  location: string;
  category: string;
  image: string;
  sellerVerified?: boolean;
  sellerRating?: number | null;
  sellerReviewCount?: number;
}

interface AiSuggestedLink {
  label: string;
  href: string;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendations?: AiListingRec[];
  suggestedCategories?: string[];
  suggestedLinks?: AiSuggestedLink[];
  followUpChips?: string[];
  navigatedTo?: string | null;
  navigatedLabel?: string | null;
  poweredBy?: string;
}

type PromptMode = 'deals' | 'find' | 'go' | 'help';

const MODE_PROMPTS: Record<PromptMode, { en: string[]; bn: string[] }> = {
  deals: {
    en: [
      'Show the biggest live price drops right now',
      'Best deals under 20,000 BDT',
      'Top rated verified seller items',
    ],
    bn: [
      'এখন সবচেয়ে বেশি দাম কমানো ডিল দেখাও',
      '২০,০০০ টাকার নিচে সেরা ডিল',
      'ভেরিফায়েড সেলারদের সেরা পণ্য',
    ],
  },
  find: {
    en: [
      'Used iPhone under 30,000 BDT in Dhaka',
      'Laptop or MacBook under 50k',
      'Teak furniture or desk listings',
    ],
    bn: [
      'ঢাকায় ৩০,০০০ টাকার নিচে আইফোন দেখাও',
      '৫০ হাজারের নিচে ল্যাপটপ দেখাও',
      'কাঠের ফার্নিচার বা ডেস্ক দেখাও',
    ],
  },
  go: {
    en: [
      'Take me to Browse Listings',
      'Open Become a Seller page',
      'Take me to Contact & Track Ticket',
    ],
    bn: [
      'সব পণ্যের পেজে নিয়ে যাও',
      'সেলার হওয়ার আবেদন পেজ খোলো',
      'কন্টাক্ট ও টিকেট ট্র্যাক পেজে যাও',
    ],
  },
  help: {
    en: [
      'How does the 60s checkout payment lock work?',
      'How do Refund PDF & POS receipts work?',
      'If a verified seller becomes a buyer, do they stay verified?',
    ],
    bn: [
      '৬০ সেকেন্ডের পেমেন্ট লক কীভাবে কাজ করে?',
      'রিফান্ড PDF ও POS রসিদ কীভাবে পাবো?',
      'ভেরিফায়েড সেলারকে Buyer করলে কি ব্যাজ থাকে?',
    ],
  },
};

function AiOrbEmblem({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  return (
    <div className={`relative flex ${dim} shrink-0 items-center justify-center`}>
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-dashed border-[#F2B142]/70"
      />
      <span className="relative flex h-[78%] w-[78%] items-center justify-center rounded-full bg-gradient-to-br from-[#2AAD80] via-[#136656] to-[#0D4B3F] shadow-[0_0_16px_rgba(50,194,162,0.45)] ring-1 ring-white/25">
        <Sparkles className={size === 'sm' ? 'h-3.5 w-3.5 text-[#FCE096]' : 'h-4 w-4 text-[#FCE096]'} />
      </span>
    </div>
  );
}

function MiniTicketRecCard({
  item,
  lang,
  onSelect,
}: {
  item: AiListingRec;
  lang: 'en' | 'bn';
  onSelect: () => void;
}) {
  const hasDrop = Boolean(item.previousPrice && item.previousPrice > item.price);
  const pct =
    item.discountPct ||
    (hasDrop && item.previousPrice
      ? Math.max(1, Math.min(99, Math.round(((item.previousPrice - item.price) / item.previousPrice) * 100)))
      : 0);
  const condLabel = translateCondition(item.condition, lang);
  const locLabel = translateLocation(item.location.split(',')[0]?.trim() || item.location, lang);
  const hasRating = typeof item.sellerRating === 'number' && (item.sellerReviewCount || 0) > 0;

  return (
    <Link
      href={`/listings/${item.id}`}
      onClick={onSelect}
      className="group block overflow-hidden rounded-[14px] border border-[#0D4B3F]/14 bg-white shadow-[0_6px_18px_rgba(13,75,63,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#136656]/40 hover:shadow-[0_10px_22px_rgba(13,75,63,0.14)] dark:border-white/12 dark:bg-[#132620]"
    >
      {/* Top white strip */}
      <div className="flex items-center gap-2.5 bg-gradient-to-t from-[#E8F5EF] via-white to-white p-2 dark:from-[#16362D] dark:via-[#132620] dark:to-[#132620]">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[9px] bg-[#EEF3F0] ring-1 ring-[#0D4B3F]/10 dark:bg-[var(--surface-soft)]">
          <img
            src={
              item.image ||
              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80'
            }
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {item.sellerVerified && (
            <span
              title="NID Verified Seller"
              className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#0D4B3F] text-[#FCE096] ring-1 ring-white"
            >
              <BadgeCheck className="h-2.5 w-2.5" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] font-bold text-[#102521] group-hover:text-[#136656] dark:text-white dark:group-hover:text-[#46D2B2]">
            {item.title}
          </div>
          <div className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] font-medium text-[#5A6D67] dark:text-[#A9C0B7]">
            <span className="truncate">{locLabel}</span>
            <span>·</span>
            <span className="shrink-0">{condLabel}</span>
            {hasRating && (
              <>
                <span>·</span>
                <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#102521] tabular-nums dark:text-white">
                  <Star className="h-2.5 w-2.5 fill-[#F2B142] text-[#F2B142]" />
                  {lang === 'bn'
                    ? toBanglaDigits((item.sellerRating as number).toFixed(1))
                    : (item.sellerRating as number).toFixed(1)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Perforated mini emerald ticket stub */}
      <div className="flex items-center justify-between gap-2 border-t border-dashed border-white/75 bg-gradient-to-r from-[#0D4B3F] to-[#136656] px-2.5 py-1.5 dark:from-[#0C2A24] dark:to-[#135D4F]">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="font-price truncate text-[12px] font-extrabold text-white tabular-nums">
            {formatBDTLocale(item.price, lang)}
          </span>
          {hasDrop && item.previousPrice && (
            <span className="font-price truncate text-[9.5px] text-white/65 line-through tabular-nums">
              {formatBDTLocale(item.previousPrice, lang)}
            </span>
          )}
          {pct > 0 && (
            <span className="shrink-0 rounded-full bg-[#F2B142] px-1.5 py-[1px] text-[8.5px] font-extrabold leading-none text-[#352203] tabular-nums">
              -{lang === 'bn' ? toBanglaDigits(pct) : pct}%
            </span>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-[9.5px] font-bold text-[#0D4B3F] transition group-hover:bg-[#F2B142] group-hover:text-[#352203]">
          {lang === 'bn' ? 'দেখুন' : 'Open'}
          <ArrowUpRight className="h-2.5 w-2.5" />
        </span>
      </div>
    </Link>
  );
}

export function BechedawAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const navTimerRef = useRef<number | null>(null);
  const hideFloatingTrigger =
    pathname?.startsWith('/dashboard') ||
    pathname === '/categories' ||
    pathname === '/login' ||
    pathname === '/register';
  const { lang, tr, t } = useLanguage();

  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<PromptMode>('deals');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: '',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      window.setTimeout(() => inputRef.current?.focus(), 220);
    };
    window.addEventListener('bechedaw:open-ai', onOpen);
    return () => {
      window.removeEventListener('bechedaw:open-ai', onOpen);
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, []);

  const handleLinkClick = (href: string) => {
    if (navTimerRef.current) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    if (window.innerWidth < 640) setOpen(false);
    router.push(href);
  };

  const resetChat = () => {
    if (navTimerRef.current) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    setMessages([{ id: 'welcome', role: 'assistant', content: '' }]);
    setInput('');
    setLoading(false);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
    } catch {
      // clipboard blocked
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const isMobile = window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      if (isMobile) document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);

    try {
      const res = await apiFetch<{
        success: boolean;
        data: {
          reply: string;
          recommendations: AiListingRec[];
          suggestedCategories: string[];
          suggestedLinks?: AiSuggestedLink[];
          followUpChips?: string[];
          navigateTo?: string | null;
          navigateLabel?: string | null;
          poweredBy?: string;
        };
      }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          currentPath: pathname || '/',
          history: nextMessages
            .filter((m) => m.id !== 'welcome')
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const targetHref = res.data.navigateTo || null;
      const targetLabel = res.data.navigateLabel || null;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.data.reply,
          recommendations: res.data.recommendations || [],
          suggestedCategories: res.data.suggestedCategories || [],
          suggestedLinks: res.data.suggestedLinks || [],
          followUpChips: res.data.followUpChips || [],
          navigatedTo: targetHref,
          navigatedLabel: targetLabel,
          poweredBy: res.data.poweredBy,
        },
      ]);

      if (targetHref && targetHref !== pathname) {
        if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
        navTimerRef.current = window.setTimeout(() => {
          router.push(targetHref);
          if (window.innerWidth < 640) setOpen(false);
          navTimerRef.current = null;
        }, 650);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            lang === 'bn'
              ? 'দুঃখিত, এই মুহূর্তে অ্যাসিস্ট্যান্টের সাথে সংযোগ করা যাচ্ছে না। অনুগ্রহ করে ব্রাউজ লিস্টিং ফিল্টার ব্যবহার করুন।'
              : 'Sorry, I had trouble reaching the marketplace assistant right now. Please try again or use Browse Listings filters directly.',
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    }
  };

  const MODE_TABS: Array<{ key: PromptMode; label: string; icon: React.ReactNode }> = [
    { key: 'deals', label: tr('Deals', 'ডিলস'), icon: <Flame className="h-3 w-3" /> },
    { key: 'find', label: tr('Find', 'খুঁজুন'), icon: <Search className="h-3 w-3" /> },
    { key: 'go', label: tr('Go', 'পেজ'), icon: <Compass className="h-3 w-3" /> },
    { key: 'help', label: tr('Help', 'সহায়তা'), icon: <HelpCircle className="h-3 w-3" /> },
  ];

  const widthClass = expanded
    ? 'sm:w-[min(460px,calc(100vw-2rem))] sm:h-[min(700px,calc(100dvh-76px))]'
    : 'sm:w-[min(368px,calc(100vw-1.5rem))] sm:h-[min(620px,calc(100dvh-92px))] [@media(min-width:1760px)]:w-[min(358px,calc((100vw-1196px)/2-20px))]';

  return (
    <>
      {/* Signature Emerald Orbital Floating Trigger Pill */}
      {!open && !hideFloatingTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw AI Shopping Assistant"
          className="group fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-3.5 z-40 flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#0D4B3F] via-[#0F584A] to-[#136656] px-3.5 py-2 text-[11.5px] font-bold text-white ring-2 ring-white/90 shadow-[0_10px_28px_-6px_rgba(6,28,22,0.52)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-6px_rgba(13,75,63,0.6)] active:scale-95 dark:ring-[#0B1211]/90 sm:bottom-[58px] sm:right-[26px] sm:px-4 sm:py-2.5 sm:text-[12px] lg:right-[34px]"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#32C2A2] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#46D2B2]" />
          </span>
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FCE096] transition-transform duration-300 group-hover:rotate-12" />
          <span className="max-[350px]:hidden">Bechedaw AI</span>
          <span className="hidden max-[350px]:inline">AI</span>
        </button>
      )}

      {/* Mobile Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[60] bg-[#06110E]/58 backdrop-blur-[2px] sm:hidden"
          />
        )}
      </AnimatePresence>

      {/* Orbital Copilot Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 390, damping: 32 }}
            role="dialog"
            aria-modal="false"
            aria-label={t('aiTitle')}
            className={`fixed inset-x-0 bottom-0 z-[70] flex h-[min(86dvh,640px)] max-h-[calc(100dvh-14px)] w-full flex-col overflow-hidden rounded-t-[26px] border border-[#0D4B3F]/20 bg-[var(--surface)] shadow-[0_24px_60px_-14px_rgba(6,28,22,0.42)] transition-[width,height] duration-250 dark:border-white/12 sm:inset-x-auto sm:bottom-4 sm:right-3 sm:z-50 sm:max-h-[calc(100dvh-68px)] sm:rounded-[24px] ${widthClass}`}
          >
            {/* Orbital Deep-Emerald Header */}
            <div className="panel-forest relative overflow-hidden text-white">
              {/* Subtle concentric radar SVG rings matching Hero Globe */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 opacity-20"
                viewBox="0 0 160 160"
                fill="none"
              >
                <circle cx="80" cy="80" r="34" stroke="#5CE0C1" strokeWidth="1" strokeDasharray="3 4" />
                <circle cx="80" cy="80" r="54" stroke="#FCE096" strokeWidth="0.9" opacity="0.7" />
                <circle cx="80" cy="80" r="74" stroke="#5CE0C1" strokeWidth="0.8" opacity="0.5" />
              </svg>

              {/* Mobile Drag Handle */}
              <div className="relative z-10 mx-auto mt-2 h-1 w-10 rounded-full bg-white/30 sm:hidden" />

              <div className="relative z-10 flex items-center justify-between gap-2 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AiOrbEmblem />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display truncate text-[13.5px] font-extrabold tracking-tight">
                        {t('aiTitle')}
                      </h2>
                      <span className="hidden rounded-full border border-[#F2B142]/45 bg-[#F2B142]/18 px-1.5 py-[1px] text-[8.5px] font-extrabold uppercase tracking-wider text-[#FCE096] sm:inline-block">
                        Copilot
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10.5px] font-semibold text-[#A9E8D7]">
                      <span className="relative flex h-1.5 w-1.5 shrink-0">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#46D2B2] opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#46D2B2]" />
                      </span>
                      {tr('Live DB · EN / বাং / Banglish', 'লাইভ ডাটাবেস · EN / বাং')}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={resetChat}
                      title={tr('New chat', 'নতুন চ্যাট')}
                      aria-label={tr('Start new chat', 'নতুন চ্যাট শুরু করুন')}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#D5ECE6] transition hover:bg-white/16 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    title={expanded ? tr('Compact view', 'ছোট করুন') : tr('Expand view', 'বড় করুন')}
                    aria-label={expanded ? 'Compact view' : 'Expand view'}
                    className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#D5ECE6] transition hover:bg-white/16 hover:text-white sm:flex"
                  >
                    {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close Bechedaw Assistant"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#D5ECE6] transition hover:bg-white/16 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick-Intent Mode Bar */}
              <div className="relative z-10 grid grid-cols-4 gap-1 px-3 pb-2.5">
                {MODE_TABS.map((mt) => {
                  const active = mode === mt.key;
                  return (
                    <button
                      key={mt.key}
                      type="button"
                      onClick={() => {
                        setMode(mt.key);
                        if (messages.length > 1) {
                          setInput(MODE_PROMPTS[mt.key][lang][0] || '');
                          inputRef.current?.focus();
                        }
                      }}
                      className={`flex cursor-pointer items-center justify-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all ${
                        active
                          ? 'bg-[#F2B142] text-[#2D1C03] shadow-sm'
                          : 'bg-white/10 text-[#D7EAE5] hover:bg-white/18'
                      }`}
                    >
                      {mt.icon}
                      <span>{mt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ambient Dotted Messages Canvas */}
            <div
              ref={scrollRef}
              className="thin-scroll relative min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#F3F8F5] p-3 dark:bg-[#0D1614]"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(13, 75, 63, 0.08) 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            >
              {messages.map((m) => {
                const displayContent = m.id === 'welcome' ? t('aiWelcome') : m.content;
                const isAssistant = m.role === 'assistant';
                const isWelcome = m.id === 'welcome';

                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className={m.role === 'user' ? 'flex justify-end' : 'flex items-start gap-2'}
                  >
                    {isAssistant && (
                      <div className="mt-0.5 hidden shrink-0 sm:block">
                        <AiOrbEmblem size="sm" />
                      </div>
                    )}

                    <div
                      className={
                        m.role === 'user'
                          ? 'max-w-[84%] rounded-[18px] rounded-br-[5px] bg-gradient-to-br from-[#0D4B3F] to-[#136656] px-3.5 py-2.5 text-[12.5px] font-medium leading-relaxed text-white shadow-[0_6px_16px_rgba(13,75,63,0.22)] sm:text-[13px]'
                          : 'min-w-0 flex-1 rounded-[18px] rounded-tl-[5px] border border-[#0D4B3F]/10 bg-white/95 p-3 text-[12.5px] text-[var(--ink)] shadow-[0_6px_20px_rgba(13,75,63,0.06)] dark:border-white/10 dark:bg-[#13221E]/95 sm:text-[13px]'
                      }
                    >
                      <p className="whitespace-pre-line break-words leading-relaxed">{displayContent}</p>

                      {isWelcome && (
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {[
                            tr('Price Drops', 'দাম কমেছে'),
                            tr('60s Safe Lock', '৬০ সে. লক'),
                            tr('Refund POS/PDF', 'রিফান্ড POS/PDF'),
                            tr('Site Copilot', 'পেজ নেভিগেটর'),
                          ].map((cap) => (
                            <span
                              key={cap}
                              className="rounded-full border border-[#0D4B3F]/12 bg-[#E8F4EF] px-2 py-0.5 text-[9.5px] font-bold text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#193A31] dark:text-[#5CE0C1]"
                            >
                              {cap}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Mini Ticket-Style Product Recommendation Cards */}
                      {m.recommendations && m.recommendations.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {m.recommendations.map((item) => (
                            <MiniTicketRecCard
                              key={item.id}
                              item={item}
                              lang={lang}
                              onSelect={() => {
                                if (window.innerWidth < 640) setOpen(false);
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Navigation Status Pill */}
                      {m.navigatedTo && (
                        <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#0D4B3F]/25 bg-[#E6F2EE] px-2.5 py-1 text-[10.5px] font-bold text-[#0D4B3F] dark:border-[#32C2A2]/30 dark:bg-[#173A31] dark:text-[#5CE0C1]">
                          <Navigation className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {pathname === m.navigatedTo
                              ? lang === 'bn'
                                ? `খোলা হয়েছে: ${m.navigatedLabel || m.navigatedTo}`
                                : `Opened ${m.navigatedLabel || m.navigatedTo}`
                              : lang === 'bn'
                                ? `খোলা হচ্ছে: ${m.navigatedLabel || m.navigatedTo}`
                                : `Opening ${m.navigatedLabel || m.navigatedTo}…`}
                          </span>
                        </div>
                      )}

                      {/* Clickable Route Chips */}
                      {m.suggestedLinks && m.suggestedLinks.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.suggestedLinks.map((lnk) => (
                            <button
                              key={`${lnk.href}-${lnk.label}`}
                              type="button"
                              onClick={() => handleLinkClick(lnk.href)}
                              className="inline-flex max-w-full cursor-pointer items-center gap-1 rounded-full border border-[#0D4B3F]/18 bg-[#F4F8F6] px-2.5 py-1 text-[10.5px] font-bold text-[#0D4B3F] transition hover:border-[#0D4B3F] hover:bg-[#0D4B3F] hover:text-white dark:border-white/15 dark:bg-white/6 dark:text-[#D5ECE6] dark:hover:bg-[#32C2A2] dark:hover:text-[#06211B]"
                            >
                              <span className="truncate">{lnk.label}</span>
                              <ArrowUpRight className="h-3 w-3 shrink-0 opacity-80" />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Category Tags */}
                      {m.suggestedCategories && m.suggestedCategories.length > 0 && !m.recommendations?.length && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {m.suggestedCategories.map((cat) => (
                            <Link
                              key={cat}
                              href={`/listings?search=${encodeURIComponent(cat)}`}
                              onClick={() => {
                                if (window.innerWidth < 640) setOpen(false);
                              }}
                              className="rounded-full bg-[#E6F2EE] px-2 py-0.5 text-[10px] font-bold text-[#0D4B3F] transition hover:bg-[#0D4B3F] hover:text-white dark:bg-[#193A31] dark:text-[#5CE0C1]"
                            >
                              #{cat}
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Smart Follow-Up Prompt Chips */}
                      {!isWelcome && m.followUpChips && m.followUpChips.length > 0 && (
                        <div className="mt-2.5 space-y-1 border-t border-[#0D4B3F]/8 pt-2 dark:border-white/10">
                          <div className="flex flex-wrap gap-1">
                            {m.followUpChips.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => void sendMessage(chip)}
                                className="cursor-pointer rounded-full border border-[#F2B142]/45 bg-[#FFF9EB] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B4300] transition hover:bg-[#F2B142] hover:text-[#2D1C03] dark:border-[#F2B142]/30 dark:bg-[#2E220D] dark:text-[#FCE096]"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Micro Footer: Grounding Source + Copy Button */}
                      {isAssistant && !isWelcome && (
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#0D4B3F]/7 pt-1.5 text-[9.5px] font-semibold text-[#6E827A] dark:border-white/8 dark:text-[#8CA69C]">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
                            {m.poweredBy === 'gemini'
                              ? tr('Gemini · Live DB', 'Gemini · লাইভ DB')
                              : tr('Live Marketplace AI', 'লাইভ মার্কেটপ্লেস AI')}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(m.id, displayContent)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 transition hover:bg-[#E6F2EE] hover:text-[#0D4B3F] dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            {copiedId === m.id ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-[#2AAD80]" />
                                <span>{tr('Copied', 'কপি হয়েছে')}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                <span>{tr('Copy', 'কপি')}</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {/* Orbital Thinking Indicator */}
              {loading && (
                <div className="flex items-center gap-2">
                  <div className="hidden shrink-0 sm:block">
                    <AiOrbEmblem size="sm" />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#0D4B3F]/12 bg-white px-3.5 py-2 text-[11.5px] font-semibold text-[#0D4B3F] shadow-sm dark:border-white/12 dark:bg-[#13221E] dark:text-[#5CE0C1]">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0D4B3F] dark:bg-[#46D2B2]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2AAD80] [animation-delay:140ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#F2B142] [animation-delay:280ms]" />
                    </span>
                    <span>{t('aiSearching')}</span>
                  </div>
                </div>
              )}

              {/* Contextual Mode Starter Prompt Cards */}
              {messages.length <= 1 && (
                <div className="space-y-1.5 pt-1">
                  <div className="px-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#5A6D67] dark:text-[#8CA69C]">
                    {t('aiTryAsking')} · {MODE_TABS.find((mt) => mt.key === mode)?.label}
                  </div>
                  {MODE_PROMPTS[mode][lang].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-[#0D4B3F]/12 bg-white/90 px-3 py-2.5 text-left text-[12px] font-semibold text-[#102521] shadow-[0_2px_10px_rgba(13,75,63,0.04)] transition hover:-translate-y-0.5 hover:border-[#136656] hover:bg-[#E8F4EF] dark:border-white/10 dark:bg-[#13221E]/90 dark:text-[#EEF4F2] dark:hover:border-[#32C2A2]/50 dark:hover:bg-[#17362E]"
                    >
                      <span className="min-w-0">{q}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#136656] opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 dark:text-[#46D2B2]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Elevated Pill Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="shrink-0 border-t border-[#0D4B3F]/10 bg-[var(--surface)] px-3 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] dark:border-white/10 sm:p-3"
            >
              <div className="flex items-center gap-2 rounded-full border border-[#0D4B3F]/16 bg-[#F4F8F6] p-1 pl-3.5 transition focus-within:border-[#136656] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2AAD80]/20 dark:border-white/14 dark:bg-[#111E1B] dark:focus-within:bg-[#152521]">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t('aiPlaceholder')}
                  className="h-8 min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--ink)] placeholder:text-[#788D85] focus:outline-none sm:text-[13px]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#0D4B3F] to-[#136656] text-white shadow-sm transition hover:from-[#136656] hover:to-[#2AAD80] active:scale-95 disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
