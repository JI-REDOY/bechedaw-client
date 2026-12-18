'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';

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

const STARTER_PROMPTS = [
  'I need a used iPhone under 30,000 BDT in Dhaka',
  'Show me laptops or cameras available now',
  'How do seller verification and payments work?',
];

export function BechedawAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am Bechedaw Assistant. Tell me what pre-owned item, budget, or location you are looking for — I only recommend real verified listings from our live marketplace.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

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
          history: nextMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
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
            'Sorry, I had trouble reaching the marketplace assistant right now. Please try again or use Browse Listings filters directly.',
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
      {/* Floating Trigger */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw AI Shopping Assistant"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 rounded-full bg-[#0E5A46] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#0E5A46]/30 transition-transform hover:-translate-y-0.5 hover:bg-[#094032] cursor-pointer"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#6EE7B7]" />
          <Sparkles className="h-4 w-4" />
          <span>Bechedaw AI</span>
        </button>
      )}

      {/* Drawer Panel */}
      {open && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[min(620px,calc(100vh-2rem))] w-[min(410px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#10211B] px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E5A46]">
                <Bot className="h-5 w-5 text-[#6EE7B7]" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold">Bechedaw Assistant</h2>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6EE7B7]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]" />
                  Gemini AI &middot; Live Verified Inventory
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Bechedaw Assistant"
              className="rounded-lg p-1.5 text-[#A6BDB4] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-[#FAF9F6] p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                <div
                  className={
                    m.role === 'user'
                      ? 'max-w-[84%] rounded-2xl rounded-br-sm bg-[#0E5A46] px-4 py-2.5 text-sm text-white'
                      : 'w-full rounded-2xl rounded-bl-sm border border-[#E4DFD4] bg-white p-3.5 text-sm text-[#141917]'
                  }
                >
                  <p className="leading-relaxed whitespace-pre-line">{m.content}</p>

                  {m.recommendations && m.recommendations.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {m.recommendations.map((item) => (
                        <Link
                          key={item.id}
                          href={`/listings/${item.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] p-2.5 transition-colors hover:border-[#0E5A46]"
                        >
                          <img
                            src={
                              item.image ||
                              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80'
                            }
                            alt={item.title}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-[#141917]">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#5B645F]">
                              {item.condition} &middot; {item.location}
                            </div>
                          </div>
                          <div className="shrink-0 text-xs font-extrabold text-[#0E5A46] tabular-nums">
                            {formatBDT(item.price)}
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
                          className="rounded-full bg-[#E6F2EE] px-2.5 py-0.5 text-[11px] font-bold text-[#0E5A46] hover:bg-[#0E5A46] hover:text-white"
                        >
                          {cat}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 rounded-2xl border border-[#E4DFD4] bg-white px-4 py-3 text-xs font-semibold text-[#5B645F]">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#0E5A46]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#0E5A46] [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#0E5A46] [animation-delay:300ms]" />
                <span>Searching verified listings...</span>
              </div>
            )}

            {messages.length <= 1 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B645F]">
                  Try asking
                </div>
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="block w-full rounded-xl border border-[#E4DFD4] bg-white px-3 py-2 text-left text-xs font-semibold text-[#141917] transition-colors hover:border-[#0E5A46] hover:bg-[#E6F2EE]/50 cursor-pointer"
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
            className="flex items-center gap-2 border-t border-[#E4DFD4] bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for phones, bikes, prices, rules..."
              className="h-10 flex-1 rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm text-[#141917] focus:border-[#0E5A46] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0E5A46] text-white transition-colors hover:bg-[#094032] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
