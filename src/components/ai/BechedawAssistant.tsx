'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  RefreshCw,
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
  retryText?: string;
}

type PromptMode = 'deals' | 'find' | 'go' | 'help';

const STORAGE_KEY = 'bechedaw_ai_chat_v2';

const WELCOME_TILES: Array<{
  id: string;
  titleEn: string;
  titleBn: string;
  subEn: string;
  subBn: string;
  promptEn: string;
  promptBn: string;
  gold?: boolean;
}> = [
  {
    id: 'drops',
    titleEn: 'Live Price Drops',
    titleBn: 'লাইভ দাম কমেছে',
    subEn: 'Biggest discounts now',
    subBn: 'সেরা ছাড়ের পণ্যসমূহ',
    promptEn: 'Show the biggest live price drops right now',
    promptBn: 'এখন সবচেয়ে বেশি দাম কমানো ডিল দেখাও',
    gold: true,
  },
  {
    id: 'budget',
    titleEn: 'Under ৳15,000',
    titleBn: '৳১৫,০০০ এর নিচে',
    subEn: 'Best budget picks',
    subBn: 'সেরা বাজেট কালেকশন',
    promptEn: 'Best verified deals under 15,000 BDT',
    promptBn: '১৫,০০০ টাকার নিচে সেরা ভেরিফায়েড ডিল দেখাও',
  },
  {
    id: 'refund',
    titleEn: 'Return & Refund',
    titleBn: 'রিটার্ন ও রিফান্ড',
    subEn: '4-step PDF/POS rules',
    subBn: '৪-ধাপের রিফান্ড নিয়ম',
    promptEn: 'How does the 4-step return-first refund and PDF/POS receipt work?',
    promptBn: '৪-ধাপের রিটার্ন-ফার্স্ট রিফান্ড ও PDF/POS রিসিপ্ট কীভাবে কাজ করে?',
  },
  {
    id: 'seller',
    titleEn: 'Open Seller Hub',
    titleBn: 'সেলার হাব খুলুন',
    subEn: 'Apply & NID guide',
    subBn: 'আবেদন ও NID গাইড',
    promptEn: 'Take me to Become a Seller page and explain NID approval',
    promptBn: 'সেলার হওয়ার আবেদন পেজ খোলো এবং NID ভেরিফিকেশন বুঝিয়ে দাও',
  },
];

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
      'How does the 4-step return-first refund work?',
      'If a verified seller becomes a buyer, do they stay verified?',
    ],
    bn: [
      '৬০ সেকেন্ডের পেমেন্ট লক কীভাবে কাজ করে?',
      '৪-ধাপের রিটার্ন-ফার্স্ট রিফান্ড কীভাবে কাজ করে?',
      'ভেরিফায়েড সেলারকে Buyer করলে কি ব্যাজ থাকে?',
    ],
  },
};

function getPageLabel(pathname: string | null, tr: (en: string, bn: string) => string): string {
  if (!pathname || pathname === '/') return tr('Home', 'হোম');
  if (pathname.startsWith('/listings/')) return tr('Listing Detail', 'পণ্যের বিস্তারিত');
  if (pathname.startsWith('/listings')) return tr('Browse Listings', 'সব পণ্য');
  if (pathname.startsWith('/categories')) return tr('Categories', 'ক্যাটাগরি');
  if (pathname.startsWith('/become-seller')) return tr('Become Seller', 'সেলার আবেদন');
  if (pathname.startsWith('/about')) return tr('About Us', 'আমাদের সম্পর্কে');
  if (pathname.startsWith('/contact')) return tr('Contact', 'যোগাযোগ');
  if (pathname.startsWith('/checkout')) return tr('Checkout', 'চেকআউট');
  if (pathname.startsWith('/promote')) return tr('Promote Brand', 'ব্র্যান্ড প্রোমো');
  return tr('Marketplace', 'মার্কেটপ্লেস');
}

/** XSS-safe inline markdown formatter supporting **bold** and BDT price highlighting */
function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold text-[#0D4B3F] dark:text-[#5CE0C1]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function AiOrbEmblem({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  return (
    <div className={`relative flex ${dim} shrink-0 items-center justify-center`}>
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border-[1.5px] border-dashed border-[#F2B142]/75"
      />
      <span className="relative flex h-[76%] w-[76%] items-center justify-center rounded-full bg-gradient-to-br from-[#2AAD80] via-[#136656] to-[#0D4B3F] shadow-[0_0_16px_rgba(50,194,162,0.45)] ring-1 ring-white/25">
        <Sparkles className={size === 'sm' ? 'h-3 w-3 text-[#FCE096]' : 'h-4 w-4 text-[#FCE096]'} />
      </span>
    </div>
  );
}

/** Mini Authenticated Claim-Ticket Card matched 1:1 to Bechedaw's signature ListingCard */
function MiniClaimTicketCard({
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
      ? Math.max(
          1,
          Math.min(99, Math.round(((item.previousPrice - item.price) / item.previousPrice) * 100)),
        )
      : 0);
  const condLabel = translateCondition(item.condition, lang);
  const locLabel = translateLocation(item.location.split(',')[0]?.trim() || item.location, lang);
  const hasRating = typeof item.sellerRating === 'number' && (item.sellerReviewCount || 0) > 0;
  const lotCode = String(item.id || '').slice(-4).toUpperCase();

  return (
    <Link
      href={`/listings/${item.id}`}
      onClick={onSelect}
      className="group block overflow-hidden rounded-[14px] border border-[#96BFAF] bg-white shadow-[0_8px_18px_-12px_rgba(13,75,63,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D4B3F] hover:shadow-[0_12px_22px_-12px_rgba(13,75,63,0.38)] dark:border-[#387260] dark:bg-[#13221E] dark:hover:border-[#32C2A2]"
    >
      {/* Top White Half */}
      <div className="flex items-center gap-2.5 bg-gradient-to-t from-[#DCEEE6] via-[#F4FBF8] to-white p-2 dark:from-[#1B4338] dark:via-[#142621] dark:to-[#13221E]">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[9px] bg-[#EEF3F0] ring-1 ring-[#0D4B3F]/10 dark:bg-[var(--surface-soft)]">
          <img
            src={
              item.image ||
              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80'
            }
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-106"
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
          <div className="truncate text-[12px] font-extrabold text-[#102521] group-hover:text-[#136656] dark:text-white dark:group-hover:text-[#5CE0C1]">
            {item.title}
          </div>
          <div className="mt-0.5 flex items-center gap-1 truncate text-[10px] font-medium text-[#516860] dark:text-[#9AB8AE]">
            <span className="truncate">{locLabel}</span>
            <span>·</span>
            <span className="shrink-0">{condLabel}</span>
            {hasRating && (
              <>
                <span>·</span>
                <span className="inline-flex shrink-0 items-center gap-0.5 font-extrabold text-[#102521] tabular-nums dark:text-white">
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

      {/* Bottom Textured Sage Ticket Stub + Vertical Tear Divider */}
      <div className="flex items-center gap-2 border-t-[1.5px] border-t-white [border-top-style:dashed] bg-[repeating-linear-gradient(-45deg,transparent_0_7px,rgba(13,75,63,0.04)_7px_8px),linear-gradient(135deg,#D1EADF_0%,#B4DCCC_100%)] px-2.5 py-1.5 dark:border-t-white/26 dark:bg-[repeating-linear-gradient(-45deg,transparent_0_7px,rgba(255,255,255,0.04)_7px_8px),linear-gradient(135deg,#21594B_0%,#184237_100%)]">
        <div className="min-w-0 flex-1">
          {lotCode && (
            <div className="font-mono text-[7.5px] font-bold leading-none tracking-[0.07em] text-[#083B30]/62 dark:text-[#EAFBF5]/60">
              LOT·{lotCode}
            </div>
          )}
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            <span className="font-price truncate text-[13px] font-extrabold leading-tight text-[#083B30] tabular-nums dark:text-[#EAFBF5]">
              {formatBDTLocale(item.price, lang)}
            </span>
            {hasDrop && item.previousPrice && (
              <span className="font-price truncate text-[9.5px] font-semibold text-[#3A6559] line-through tabular-nums dark:text-[#A1CCC0]">
                {formatBDTLocale(item.previousPrice, lang)}
              </span>
            )}
            {pct > 0 && (
              <span className="shrink-0 rounded-full bg-[#F2B142] px-1.5 py-[1px] text-[8px] font-extrabold leading-none text-[#352203] tabular-nums">
                -{lang === 'bn' ? toBanglaDigits(pct) : pct}%
              </span>
            )}
          </div>
        </div>

        <span
          aria-hidden="true"
          className="h-6 border-l-[1.5px] border-dashed border-[#083B30]/22 dark:border-white/22"
        />

        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#0D4B3F] px-2.5 py-1 text-[9.5px] font-extrabold text-white shadow-xs transition group-hover:bg-[#F2B142] group-hover:text-[#352203] dark:bg-[#32C2A2] dark:text-[#06211B] dark:group-hover:bg-[#F2B142]">
          {lang === 'bn' ? 'দেখুন' : 'Open'}
          <ArrowUpRight className="h-2.5 w-2.5" />
        </span>
      </div>
    </Link>
  );
}

const DEFAULT_WELCOME: ChatEntry = { id: 'welcome', role: 'assistant', content: '' };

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
  const [showModeDrawer, setShowModeDrawer] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatEntry[]>([DEFAULT_WELCOME]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hydrate conversation from sessionStorage so auto-navigation preserves chat history
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-20));
        }
      }
    } catch {
      // sessionStorage unavailable
    }
  }, []);

  // Persist messages on updates
  useEffect(() => {
    try {
      if (messages.length > 1) {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
      }
    } catch {
      // ignore quota/storage errors
    }
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    window.setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 60);
  }, []);

  // Global open event + Ctrl/Cmd+J keyboard toggle
  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      window.setTimeout(() => inputRef.current?.focus(), 220);
    };
    const onShortcut = (e: KeyboardEvent) => {
      if (hideFloatingTrigger) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setOpen((v) => {
          const next = !v;
          if (next) window.setTimeout(() => inputRef.current?.focus(), 220);
          return next;
        });
      }
    };
    window.addEventListener('bechedaw:open-ai', onOpen);
    window.addEventListener('keydown', onShortcut);
    return () => {
      window.removeEventListener('bechedaw:open-ai', onOpen);
      window.removeEventListener('keydown', onShortcut);
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, [hideFloatingTrigger]);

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
    setMessages([DEFAULT_WELCOME]);
    setInput('');
    setLoading(false);
    setShowModeDrawer(false);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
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
    scrollToBottom();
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
  }, [open, scrollToBottom]);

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
    setShowModeDrawer(false);
    setLoading(true);
    scrollToBottom();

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
            .filter((m) => m.id !== 'welcome' && !m.retryText)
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
          retryText: trimmed,
          content:
            lang === 'bn'
              ? 'দুঃখিত, এই মুহূর্তে অ্যাসিস্ট্যান্টের সাথে সংযোগ করা যাচ্ছে না। আবার চেষ্টা করুন বা সরাসরি ব্রাউজ লিস্টিং ফিল্টার ব্যবহার করুন।'
              : 'Sorry, I had trouble reaching the marketplace assistant right now. Retry below or use Browse Listings filters directly.',
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const MODE_TABS: Array<{ key: PromptMode; label: string; icon: React.ReactNode }> = [
    { key: 'deals', label: tr('Deals', 'ডিলস'), icon: <Flame className="h-3 w-3" /> },
    { key: 'find', label: tr('Find', 'খুঁজুন'), icon: <Search className="h-3 w-3" /> },
    { key: 'go', label: tr('Go', 'পেজ'), icon: <Compass className="h-3 w-3" /> },
    { key: 'help', label: tr('Help', 'সহায়তা'), icon: <HelpCircle className="h-3 w-3" /> },
  ];

  const pageLabel = getPageLabel(pathname, tr);
  const widthClass = expanded
    ? 'sm:w-[min(468px,calc(100vw-2rem))] sm:h-[min(710px,calc(100dvh-76px))]'
    : 'sm:w-[min(380px,calc(100vw-1.5rem))] sm:h-[min(640px,calc(100dvh-88px))] [@media(min-width:1760px)]:w-[min(368px,calc((100vw-1196px)/2-20px))]';

  return (
    <>
      {/* Signature Emerald Concierge Floating Trigger Pill */}
      {!open && !hideFloatingTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw AI Concierge"
          className="group fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-3.5 z-40 flex cursor-pointer items-center gap-2 rounded-full border border-[#32C2A2]/30 bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(255,255,255,0.03)_8px_9px),linear-gradient(135deg,#0D4B3F_0%,#136656_100%)] px-3.5 py-2 text-[11.5px] font-bold text-white ring-2 ring-white/90 shadow-[0_12px_30px_-6px_rgba(6,28,22,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F2B142]/70 hover:shadow-[0_16px_36px_-6px_rgba(13,75,63,0.65)] active:scale-95 dark:ring-[#0B1211]/90 sm:bottom-[58px] sm:right-[26px] sm:px-4 sm:py-2.5 sm:text-[12px] lg:right-[34px]"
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
            className="fixed inset-0 z-[60] bg-[#06110E]/60 backdrop-blur-[2px] sm:hidden"
          />
        )}
      </AnimatePresence>

      {/* Bechedaw Concierge Copilot Drawer */}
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
            className={`fixed inset-x-0 bottom-0 z-[70] flex h-[min(86dvh,650px)] max-h-[calc(100dvh-14px)] w-full flex-col overflow-hidden rounded-t-[26px] border border-[#0D4B3F]/22 bg-[var(--surface)] shadow-[0_28px_64px_-16px_rgba(6,28,22,0.46)] transition-[width,height] duration-250 dark:border-white/14 sm:inset-x-auto sm:bottom-4 sm:right-3 sm:z-50 sm:max-h-[calc(100dvh-68px)] sm:rounded-[26px] ${widthClass}`}
          >
            {/* Textured Deep-Forest Editorial Header */}
            <div className="relative overflow-hidden bg-[repeating-linear-gradient(-45deg,transparent_0_11px,rgba(255,255,255,0.024)_11px_12px),linear-gradient(155deg,#103A30_0%,#061F19_100%)] text-white">
              {/* Concentric dashed orbital radar rings */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 opacity-22"
                viewBox="0 0 160 160"
                fill="none"
              >
                <circle cx="80" cy="80" r="34" stroke="#5CE0C1" strokeWidth="1" strokeDasharray="3 4" />
                <circle cx="80" cy="80" r="54" stroke="#FCE096" strokeWidth="0.9" opacity="0.72" />
                <circle cx="80" cy="80" r="74" stroke="#5CE0C1" strokeWidth="0.8" opacity="0.45" />
              </svg>

              {/* Mobile Drag Handle */}
              <div className="relative z-10 mx-auto mt-2 h-1 w-10 rounded-full bg-white/30 sm:hidden" />

              <div className="relative z-10 flex items-center justify-between gap-2 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AiOrbEmblem />
                  <div className="min-w-0">
                    <h2 className="font-display truncate text-[14.5px] font-extrabold leading-tight tracking-[-0.02em]">
                      {lang === 'bn' ? (
                        t('aiTitle')
                      ) : (
                        <>
                          Bechedaw{' '}
                          <span className="font-serif font-semibold italic text-[#5CE0C1]">
                            Concierge
                          </span>
                        </>
                      )}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10px] font-semibold text-[#A9E8D7]">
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
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#D5ECE6] transition hover:bg-white/18 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    title={expanded ? tr('Compact view', 'ছোট করুন') : tr('Expand view', 'বড় করুন')}
                    aria-label={expanded ? 'Compact view' : 'Expand view'}
                    className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#D5ECE6] transition hover:bg-white/18 hover:text-white sm:flex"
                  >
                    {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close Bechedaw Assistant"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#D5ECE6] transition hover:bg-white/18 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Sliding Segmented Mode Bar */}
              <div className="relative z-10 px-3 pb-3">
                <div className="grid grid-cols-4 gap-0.5 rounded-full border border-white/10 bg-white/[0.07] p-0.5">
                  {MODE_TABS.map((mt) => {
                    const active = mode === mt.key;
                    return (
                      <button
                        key={mt.key}
                        type="button"
                        onClick={() => {
                          setMode(mt.key);
                          if (messages.length > 1) {
                            setShowModeDrawer((cur) => (mode === mt.key ? !cur : true));
                          }
                        }}
                        className={`relative flex cursor-pointer items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[10.5px] font-bold transition-colors ${
                          active ? 'text-[#2D1C03]' : 'text-[#D7EAE5] hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="ai-copilot-mode-pill"
                            transition={{ type: 'spring', stiffness: 430, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[#F2B142] shadow-[0_2px_8px_rgba(242,177,66,0.38)]"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-1">
                          {mt.icon}
                          <span>{mt.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Ambient Dotted Messages Canvas */}
            <div
              ref={scrollRef}
              className="thin-scroll relative min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#F3F8F5] p-3 dark:bg-[#0D1614]"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(13, 75, 63, 0.075) 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            >
              {messages.map((m) => {
                const isAssistant = m.role === 'assistant';
                const isWelcome = m.id === 'welcome';

                // Rich Interactive Welcome Concierge Card
                if (isWelcome) {
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, ease: 'easeOut' }}
                      className="rounded-[20px] border border-[#C2D9D0] bg-white p-3.5 shadow-[0_10px_24px_-16px_rgba(13,75,63,0.22)] dark:border-white/12 dark:bg-[#13221E]"
                    >
                      <div className="mb-1 inline-flex items-center gap-1.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#136656] dark:text-[#5CE0C1]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                        {tr('Live Marketplace Copilot', 'লাইভ মার্কেটপ্লেস কোপাইলট')}
                      </div>
                      <h3 className="font-display text-[15.5px] font-extrabold leading-snug tracking-[-0.02em] text-[#102521] dark:text-white">
                        {lang === 'bn' ? (
                          'আজ আপনাকে কীভাবে সাহায্য করতে পারি?'
                        ) : (
                          <>
                            What can I find for you{' '}
                            <span className="font-serif font-semibold italic text-[#136656] dark:text-[#5CE0C1]">
                              today?
                            </span>
                          </>
                        )}
                      </h3>
                      <p className="mt-1 text-[11.5px] leading-[1.48] text-[#546B63] dark:text-[#9CBAB0]">
                        {tr(
                          'Grounded strictly in verified listings, seller ratings & live Bechedaw rules.',
                          'শুধুমাত্র ভেরিফায়েড লিস্টিং, সেলার রেটিং ও লাইভ নিয়মের ভিত্তিতে উত্তর দেই।',
                        )}
                      </p>

                      {/* 2×2 Textured Voucher Action Tiles */}
                      <div className="mt-3 grid grid-cols-2 gap-1.5">
                        {WELCOME_TILES.map((tile) => (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => void sendMessage(lang === 'bn' ? tile.promptBn : tile.promptEn)}
                            className={`group flex cursor-pointer flex-col items-start rounded-[13px] border p-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm ${
                              tile.gold
                                ? 'border-[#E7CE94] bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(122,79,4,0.03)_8px_9px),linear-gradient(135deg,#FFFDF4_0%,#FCECC4_100%)] hover:border-[#D99B16] dark:border-[#6B4F1C] dark:bg-[linear-gradient(135deg,#2E230F_0%,#22190A_100%)]'
                                : 'border-[#C5DCD2] bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(13,75,63,0.028)_8px_9px),linear-gradient(135deg,#F3FAF6_0%,#DCF0E6_100%)] hover:border-[#0D4B3F] dark:border-[#2A5045] dark:bg-[linear-gradient(135deg,#19352D_0%,#122620_100%)]'
                            }`}
                          >
                            <span
                              className={`text-[11px] font-extrabold leading-tight ${
                                tile.gold
                                  ? 'text-[#563603] dark:text-[#F6CA70]'
                                  : 'text-[#083B30] dark:text-[#EAFBF5]'
                              }`}
                            >
                              {lang === 'bn' ? tile.titleBn : tile.titleEn}
                            </span>
                            <span className="mt-0.5 text-[9.5px] font-medium text-[#4A685E] dark:text-[#9CBAB0]">
                              {lang === 'bn' ? tile.subBn : tile.subEn}
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  );
                }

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
                          ? 'max-w-[85%] rounded-[18px] rounded-br-[5px] bg-gradient-to-br from-[#0D4B3F] to-[#136656] px-3.5 py-2.5 text-[12.5px] font-semibold leading-relaxed text-white shadow-[0_6px_16px_rgba(13,75,63,0.22)] sm:text-[13px]'
                          : 'min-w-0 flex-1 rounded-[18px] rounded-tl-[5px] border border-[#C9DDD4] bg-white p-3 text-[12.5px] text-[var(--ink)] shadow-[0_8px_20px_-14px_rgba(13,75,63,0.16)] dark:border-white/11 dark:bg-[#13221E] sm:text-[13px]'
                      }
                    >
                      <p className="whitespace-pre-line break-words leading-relaxed">
                        {isAssistant ? renderFormattedText(m.content) : m.content}
                      </p>

                      {/* Retry Button for Failed Assistant Messages */}
                      {m.retryText && (
                        <button
                          type="button"
                          onClick={() => void sendMessage(m.retryText!)}
                          className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0D4B3F]/22 bg-[#E6F2EE] px-3 py-1 text-[11px] font-bold text-[#0D4B3F] transition hover:bg-[#0D4B3F] hover:text-white dark:border-[#32C2A2]/30 dark:bg-[#183830] dark:text-[#5CE0C1]"
                        >
                          <RefreshCw className="h-3 w-3" />
                          {tr('Retry', 'আবার চেষ্টা করুন')}
                        </button>
                      )}

                      {/* Mini Authenticated Claim-Ticket Recommendation Cards */}
                      {m.recommendations && m.recommendations.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {m.recommendations.map((item) => (
                            <MiniClaimTicketCard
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
                      {m.followUpChips && m.followUpChips.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1 border-t border-[#0D4B3F]/8 pt-2 dark:border-white/10">
                          {m.followUpChips.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => void sendMessage(chip)}
                              className="cursor-pointer rounded-full border border-[#F2B142]/50 bg-[#FFF8E8] px-2.5 py-0.5 text-[10px] font-bold text-[#664004] transition hover:bg-[#F2B142] hover:text-[#2D1C03] dark:border-[#F2B142]/35 dark:bg-[#2E220D] dark:text-[#F6CA70]"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Micro Footer: Grounding Source + Copy Button */}
                      {isAssistant && !m.retryText && (
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#0D4B3F]/8 pt-1.5 text-[9.5px] font-semibold text-[#677E75] dark:border-white/8 dark:text-[#8CA69C]">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
                            {m.poweredBy === 'gemini'
                              ? tr('Gemini · Live DB', 'Gemini · লাইভ DB')
                              : tr('Live Marketplace AI', 'লাইভ মার্কেটপ্লেস AI')}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(m.id, m.content)}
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
                <div className="flex items-center gap-2" aria-live="polite">
                  <div className="hidden shrink-0 sm:block">
                    <AiOrbEmblem size="sm" />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#B7D2C6] bg-white px-3.5 py-2 text-[11.5px] font-semibold text-[#0D4B3F] shadow-sm dark:border-white/12 dark:bg-[#13221E] dark:text-[#5CE0C1]">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0D4B3F] dark:bg-[#46D2B2]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2AAD80] [animation-delay:140ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#F2B142] [animation-delay:280ms]" />
                    </span>
                    <span>{t('aiSearching')}</span>
                  </div>
                </div>
              )}

              {/* Mode-Specific Starter Prompts (when conversation just started) */}
              {messages.length <= 1 && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-1.5 pt-0.5"
                  >
                    <div className="px-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.1em] text-[#5A6D67] dark:text-[#8CA69C]">
                      {t('aiTryAsking')} · {MODE_TABS.find((mt) => mt.key === mode)?.label}
                    </div>
                    {MODE_PROMPTS[mode][lang].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-[#C9DDD4] bg-white/92 px-3 py-2 text-left text-[12px] font-semibold text-[#102521] shadow-[0_2px_10px_rgba(13,75,63,0.04)] transition hover:-translate-y-0.5 hover:border-[#0D4B3F] hover:bg-[#E8F4EF] dark:border-white/10 dark:bg-[#13221E]/92 dark:text-[#EEF4F2] dark:hover:border-[#32C2A2]/50 dark:hover:bg-[#17362E]"
                      >
                        <span className="min-w-0">{q}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#136656] opacity-65 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 dark:text-[#46D2B2]" />
                      </button>
                    ))}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>

            {/* Optional Quick Mode Strip Mid-Conversation (doesn't clobber input!) */}
            <AnimatePresence>
              {messages.length > 1 && showModeDrawer && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden border-t border-[#D6E6DF] bg-[#F4FAF7] dark:border-white/10 dark:bg-[#12201C]"
                >
                  <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {MODE_PROMPTS[mode][lang].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="shrink-0 cursor-pointer rounded-full border border-[#B2CFC3] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#0D4B3F] transition hover:border-[#0D4B3F] hover:bg-[#E6F2EE] dark:border-[#2D5549] dark:bg-[#18312A] dark:text-[#5CE0C1]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Context-Aware Textured Composer Dock */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="shrink-0 border-t border-[#CFE0D8] bg-gradient-to-b from-[#F5FBF8] to-white px-3 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] dark:border-white/10 dark:from-[#0F1A17] dark:to-[#0D1614] sm:p-3 sm:pt-2"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[9.5px] font-bold text-[#5D746B] dark:text-[#8AA79D]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F2EE] px-2 py-0.5 text-[#0D4B3F] dark:bg-[#18352D] dark:text-[#5CE0C1]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
                  {tr('Page:', 'পেজ:')} {pageLabel}
                </span>
                <span className="hidden sm:inline">
                  {messages.length > 1
                    ? tr('Saved in session', 'সেশনে সেভ করা আছে')
                    : tr('Ctrl+J toggle', 'Ctrl+J টগল')}
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-full border-[1.5px] border-[#B9D2C7] bg-white p-1 pl-3.5 transition focus-within:border-[#0D4B3F] focus-within:ring-2 focus-within:ring-[#2AAD80]/20 dark:border-[#2A5045] dark:bg-[#13221E] dark:focus-within:border-[#32C2A2]">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={tr('Ask in EN, বাংলা or Banglish…', 'EN, বাংলা বা Banglish-এ লিখুন…')}
                  className="h-8 min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--ink)] placeholder:text-[#788D85] focus:outline-none sm:text-[13px]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#0D4B3F] to-[#136656] text-white shadow-sm transition hover:from-[#136656] hover:to-[#2AAD80] active:scale-95 disabled:opacity-45 dark:from-[#32C2A2] dark:to-[#26A98D] dark:text-[#06211B]"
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
