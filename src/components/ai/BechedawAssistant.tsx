'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, Send, Sparkles, X } from 'lucide-react';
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

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendations?: AiListingRec[];
  suggestedCategories?: string[];
}

const STARTER_PROMPTS = {
  en: [
    'I need a used iPhone under 30,000 BDT in Dhaka',
    'Show me laptops or cameras available now',
    'How do seller verification and payments work?',
  ],
  bn: [
    'ঢাকায় ৩০,০০০ টাকার নিচে ব্যবহৃত আইফোন দেখাও',
    'এখন কী কী ল্যাপটপ বা ক্যামেরা আছে?',
    'সেলার ভেরিফিকেশন ও পেমেন্ট কীভাবে কাজ করে?',
  ],
};

export function BechedawAssistant() {
  const pathname = usePathname();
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
    return () => window.removeEventListener('bechedaw:open-ai', onOpen);
  }, []);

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
        };
      }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages
            .filter((m) => m.id !== 'welcome')
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.data.reply,
          recommendations: res.data.recommendations || [],
          suggestedCategories: res.data.suggestedCategories || [],
        },
      ]);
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
      {/* Floating Pill Trigger (hidden on /dashboard/* & /categories which has its own AI CTA bar) */}
      {!open && !hideFloatingTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw AI Shopping Assistant"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 py-2 text-[12px] font-bold text-[var(--brand-ink)] shadow-[var(--shadow-float)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[var(--brand-dark)] cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[var(--honey)]" />
          <span>Bechedaw AI</span>
        </button>
      )}

      {/* Dual-Theme Side-Rail Drawer (fits cleanly inside right gutter on wide PC monitors) */}
      {open && (
        <div className="fixed bottom-4 right-3 z-50 flex h-[min(600px,calc(100vh-96px))] w-[min(340px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)] [@media(min-width:1760px)]:w-[min(338px,calc((100vw-1196px)/2-22px))]">
          {/* Header */}
          <div className="panel-forest flex items-center justify-between px-4 py-3 text-white">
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

          {/* Messages */}
          <div ref={scrollRef} className="thin-scroll flex-1 space-y-3 overflow-y-auto bg-[var(--band)] p-3">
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
                        ? 'max-w-[84%] rounded-2xl rounded-br-sm bg-[var(--brand)] px-4 py-2.5 text-sm font-medium text-[var(--brand-ink)]'
                        : 'w-full rounded-2xl rounded-bl-sm border border-[var(--border-soft)] bg-[var(--surface)] p-3.5 text-sm text-[var(--ink)] shadow-[var(--shadow-card)]'
                    }
                  >
                    <p className="leading-relaxed whitespace-pre-line">{displayContent}</p>

                    {m.recommendations && m.recommendations.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {m.recommendations.map((item) => (
                          <Link
                            key={item.id}
                            href={`/listings/${item.id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-2.5 transition-colors hover:border-[var(--brand)]"
                          >
                            <img
                              src={
                                item.image ||
                                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80'
                              }
                              alt={item.title}
                              className="h-11 w-11 shrink-0 rounded-[10px] border border-[var(--border-soft)] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-bold text-[var(--ink)]">
                                {item.title}
                              </div>
                              <div className="truncate text-[11px] text-[var(--muted)]">
                                {item.condition} &middot; {item.location}
                              </div>
                            </div>
                            <div className="shrink-0 text-xs font-extrabold text-[var(--brand-text)] tabular-nums">
                              {formatBDTLocale(item.price, lang)}
                            </div>
                          </Link>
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

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--border-soft)] bg-[var(--surface)] p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('aiPlaceholder')}
              className="h-9 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 text-[12.5px] text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--brand-ink)] transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
