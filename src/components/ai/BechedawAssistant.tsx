'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bot, Navigation, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatBDTLocale } from '@/lib/i18n';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface AiListingRec {
  id: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  category: string;
  image: string;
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
  navigatedTo?: string | null;
  navigatedLabel?: string | null;
}

const STARTER_PROMPTS = {
  en: [
    'I need a used iPhone under 30,000 BDT in Dhaka',
    'How do seller verification and payments work?',
    'Take me to Contact & Track Ticket page',
  ],
  bn: [
    'ঢাকায় ৩০,০০০ টাকার নিচে ব্যবহৃত আইফোন দেখাও',
    'সেলার ভেরিফিকেশন ও পেমেন্ট কীভাবে কাজ করে?',
    'আমাকে কন্টাক্ট ও টিকেট ট্র্যাক পেজে নিয়ে যাও',
  ],
};

export function BechedawAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const navTimerRef = useRef<number | null>(null);
  const hideFloatingTrigger =
    pathname?.startsWith('/dashboard') ||
    pathname === '/categories' ||
    pathname === '/login' ||
    pathname === '/register';
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: '',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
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
          navigateTo?: string | null;
          navigateLabel?: string | null;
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
          navigatedTo: targetHref,
          navigatedLabel: targetLabel,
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

  return (
    <>
      {/* Floating Pill Trigger (safe-area aware, compact on tiny phones) */}
      {!open && !hideFloatingTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw AI Shopping Assistant"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-3.5 z-40 flex items-center gap-1.5 rounded-full bg-[var(--brand)] px-3 py-2 text-[11.5px] font-bold text-[var(--brand-ink)] ring-2 ring-white/90 shadow-[0_8px_24px_-4px_rgba(6,28,22,0.45)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[var(--brand-dark)] active:scale-95 dark:ring-[#0B1211]/90 sm:bottom-[58px] sm:right-[26px] sm:px-3.5 sm:text-[12px] lg:right-[34px] cursor-pointer"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--honey)]" />
          <span className="max-[350px]:hidden">Bechedaw AI</span>
          <span className="hidden max-[350px]:inline">AI</span>
        </button>
      )}

      {/* Mobile Backdrop (sm:hidden so PC side-rail stays non-blocking) */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[60] bg-[#06110E]/55 backdrop-blur-[2px] sm:hidden"
          />
        )}
      </AnimatePresence>

      {/* Responsive Drawer: full-width dvh Bottom Sheet on phones, Side-Rail Drawer on PC */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            role="dialog"
            aria-modal="false"
            aria-label={t('aiTitle')}
            className="fixed inset-x-0 bottom-0 z-[70] flex h-[min(82dvh,620px)] max-h-[calc(100dvh-16px)] w-full flex-col overflow-hidden rounded-t-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)] sm:inset-x-auto sm:bottom-4 sm:right-3 sm:z-50 sm:h-[min(600px,calc(100dvh-96px))] sm:max-h-[calc(100dvh-84px)] sm:w-[min(350px,calc(100vw-1.5rem))] sm:rounded-[22px] [@media(min-width:1760px)]:w-[min(338px,calc((100vw-1196px)/2-22px))]"
          >
            {/* Mobile Drag Handle */}
            <div className="panel-forest flex flex-col text-white">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/30 sm:hidden" />
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-2.5 sm:py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                    <Bot className="h-4 w-4 text-[#46D2B2]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-[13px] font-extrabold">{t('aiTitle')}</h2>
                    <p className="flex items-center gap-1.5 truncate text-[10.5px] font-semibold text-[#F6CA70]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2B142]" />
                      {t('aiSubtitle')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Bechedaw Assistant"
                  className="shrink-0 rounded-lg p-1.5 text-[#A9C4BC] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="thin-scroll min-h-0 flex-1 space-y-3 overflow-y-auto bg-[var(--band)] p-3">
              {messages.map((m) => {
                const displayContent = m.id === 'welcome' ? t('aiWelcome') : m.content;
                return (
                  <div
                    key={m.id}
                    className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                  >
                    <div
                      className={
                        m.role === 'user'
                          ? 'max-w-[84%] rounded-2xl rounded-br-sm bg-[var(--brand)] px-3.5 py-2 text-[13px] font-medium text-[var(--brand-ink)] sm:px-4 sm:py-2.5 sm:text-sm'
                          : 'w-full rounded-2xl rounded-bl-sm border border-[var(--border-soft)] bg-[var(--surface)] p-3 text-[13px] text-[var(--ink)] shadow-[var(--shadow-card)] sm:p-3.5 sm:text-sm'
                      }
                    >
                      <p className="leading-relaxed whitespace-pre-line break-words">{displayContent}</p>

                      {m.recommendations && m.recommendations.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {m.recommendations.map((item) => (
                            <Link
                              key={item.id}
                              href={`/listings/${item.id}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center gap-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-2 transition-colors hover:border-[var(--brand)] sm:gap-3 sm:p-2.5"
                            >
                              <img
                                src={
                                  item.image ||
                                  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80'
                                }
                                alt={item.title}
                                className="h-10 w-10 shrink-0 rounded-[10px] border border-[var(--border-soft)] object-cover sm:h-11 sm:w-11"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-bold text-[var(--ink)]">
                                  {item.title}
                                </div>
                                <div className="truncate text-[10.5px] text-[var(--muted)] sm:text-[11px]">
                                  {item.condition} &middot; {item.location}
                                </div>
                              </div>
                              <div className="shrink-0 text-[11.5px] font-extrabold text-[var(--brand-text)] tabular-nums sm:text-xs">
                                {formatBDTLocale(item.price, lang)}
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      {m.navigatedTo && (
                        <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--brand-text)]">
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

                      {m.suggestedLinks && m.suggestedLinks.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.suggestedLinks.map((lnk) => (
                            <button
                              key={`${lnk.href}-${lnk.label}`}
                              type="button"
                              onClick={() => handleLinkClick(lnk.href)}
                              className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] cursor-pointer"
                            >
                              <span className="truncate">{lnk.label}</span>
                              <ArrowUpRight className="h-3 w-3 shrink-0 opacity-75" />
                            </button>
                          ))}
                        </div>
                      )}

                      {m.suggestedCategories && m.suggestedCategories.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.suggestedCategories.map((cat) => (
                            <Link
                              key={cat}
                              href={`/listings?search=${encodeURIComponent(cat)}`}
                              onClick={() => setOpen(false)}
                              className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-text)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)]"
                            >
                              {cat}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] px-4 py-3 text-xs font-semibold text-[var(--muted)]">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] [animation-delay:300ms]" />
                  <span>{t('aiSearching')}</span>
                </div>
              )}

              {messages.length <= 1 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {t('aiTryAsking')}
                  </div>
                  {STARTER_PROMPTS[lang].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="block w-full rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] px-3 py-2 text-left text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]/60 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input (safe-area bottom padding prevents gesture bar overlap) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex shrink-0 items-center gap-2 border-t border-[var(--border-soft)] bg-[var(--surface)] px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('aiPlaceholder')}
                className="h-10 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 text-[13px] text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none sm:h-9 sm:text-[12.5px]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--brand-ink)] transition-opacity hover:opacity-90 disabled:opacity-50 sm:h-9 sm:w-9 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
