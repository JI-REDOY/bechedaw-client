'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

interface ChatConversation {
  _id: string;
  listingId?: { _id: string; title: string; images?: string[]; price?: number };
  participants: { _id: string; name: string; businessName?: string; profileImage?: string }[];
  lastMessage: string;
  lastMessageAt: string;
}

interface ChatMessage {
  _id: string;
  conversationId: string;
  senderId: { _id: string; name: string; profileImage?: string };
  text: string;
  createdAt: string;
}

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

function MessagesInner() {
  const { user } = useAuth();
  const { tr, formatPrice } = useLanguage();
  const searchParams = useSearchParams();
  const initialConv = searchParams.get('conv');
  const initialListingId = searchParams.get('listingId');

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConv);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialConv || initialListingId));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const startedListingRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadConvs = async (preferId?: string | null) => {
      try {
        const res = await apiFetch<{ success: boolean; data: ChatConversation[] }>('/chat/conversations');
        if (!active) return;
        const list = res.data || [];
        setConversations(list);
        if (preferId) {
          setActiveId(preferId);
        } else {
          setActiveId((cur) => cur || list[0]?._id || null);
        }
      } catch {
        // ignore
      }
    };

    if (initialListingId && startedListingRef.current !== initialListingId) {
      startedListingRef.current = initialListingId;
      apiFetch<{ success: boolean; data: ChatConversation }>('/chat/conversations', {
        method: 'POST',
        body: JSON.stringify({ listingId: initialListingId }),
      })
        .then((res) => loadConvs(res.data._id))
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : 'Could not open conversation');
          void loadConvs(initialConv);
        });
    } else {
      void loadConvs(initialConv);
    }

    return () => {
      active = false;
    };
  }, [user, initialListingId, initialConv]);

  useEffect(() => {
    if (!user) return;
    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;
    socket.emit('user:join', user._id);

    socket.on('chat:message', (msg: ChatMessage) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      setConversations((prev) =>
        prev.map((c) =>
          c._id === msg.conversationId
            ? { ...c, lastMessage: msg.text, lastMessageAt: msg.createdAt }
            : c,
        ),
      );
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (!activeId) return;
    socketRef.current?.emit('chat:join', activeId);
    apiFetch<{ success: boolean; data: ChatMessage[] }>(`/chat/conversations/${activeId}/messages`)
      .then((res) => {
        setMessages(res.data || []);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'auto' }), 50);
      })
      .catch(() => setMessages([]));

    return () => {
      socketRef.current?.emit('chat:leave', activeId);
    };
  }, [activeId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !text.trim() || sending) return;
    setSending(true);
    try {
      const res = await apiFetch<{ success: boolean; data: ChatMessage }>(
        `/chat/conversations/${activeId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ text: text.trim() }),
        },
      );
      setMessages((prev) =>
        prev.some((m) => m._id === res.data._id) ? prev : [...prev, res.data],
      );
      setText('');
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c._id === activeId);

  return (
    <DashboardShell
      roleScope="any"
      title={tr('Real-Time Messages', 'রিয়েল-টাইম মেসেজ')}
      subtitle={tr('Live buyer & seller chat powered by Socket.io', 'ক্রেতা ও বিক্রেতার সাথে সরাসরি লাইভ চ্যাট')}
    >
      <div className="grid h-[calc(100vh-164px)] min-h-[460px] grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] lg:h-[calc(100vh-104px)] lg:grid-cols-12">
        {/* Conversations List */}
        <div
          className={`thin-scroll overflow-y-auto border-[var(--border-soft)] lg:col-span-4 lg:block lg:border-r ${
            mobileShowThread ? 'hidden' : 'block'
          }`}
        >
          <div className="border-b border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr(`Conversations (${conversations.length})`, `কথোপকথন (${conversations.length})`)}
          </div>
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">
              <MessageSquare className="mx-auto h-8 w-8 text-[var(--subtle)]" />
              <p className="mt-2 font-semibold">{tr('No messages yet', 'এখনো কোনো মেসেজ নেই')}</p>
              <p className="mt-1 text-xs">
                {tr(
                  'Click “Message Seller” on any listing to start chatting.',
                  'চ্যাট শুরু করতে যেকোনো পণ্যে “মেসেজ দিন” বাটনে ক্লিক করুন।',
                )}
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const other = conv.participants.find((p) => p._id !== user?._id) || conv.participants[0];
              const isSelected = conv._id === activeId;
              return (
                <button
                  key={conv._id}
                  type="button"
                  onClick={() => {
                    setActiveId(conv._id);
                    setMobileShowThread(true);
                  }}
                  className={`flex w-full items-center gap-3 border-b border-[var(--border-soft)] p-3.5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[var(--brand-soft)]/70' : 'hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  <img
                    src={
                      conv.listingId?.images?.[0] ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=120&q=80'
                    }
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[var(--ink)]">
                      {other?.businessName || other?.name}
                    </div>
                    <div className="truncate text-xs font-medium text-[var(--brand-text)]">
                      {conv.listingId?.title}
                    </div>
                    <div className="truncate text-xs text-[var(--muted)]">
                      {conv.lastMessage || 'Conversation started'}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Message Thread */}
        <div
          className={`min-h-0 flex-col lg:col-span-8 lg:flex ${
            mobileShowThread ? 'flex h-full' : 'hidden'
          }`}
        >
          {!activeConv ? (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-[var(--muted)]">
              Select a conversation to start messaging.
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5 border-b border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] lg:hidden cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold text-[var(--ink)]">
                    {activeConv.listingId?.title}
                  </div>
                  {activeConv.listingId?.price && (
                    <div className="font-price text-xs font-bold text-[var(--brand-text)]">
                      {formatPrice(activeConv.listingId.price)}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {messages.map((m) => {
                  const mine = m.senderId?._id === user?._id;
                  return (
                    <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'rounded-br-sm bg-[var(--brand)] text-[var(--brand-ink)]'
                            : 'rounded-bl-sm border border-[var(--border)] bg-[var(--band)] text-[var(--ink)]'
                        }`}
                      >
                        <p className="leading-relaxed">{m.text}</p>
                        <div
                          className={`mt-1 text-[10px] ${mine ? 'text-[var(--brand-ink)]/75' : 'text-[var(--muted)]'}`}
                        >
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2.5 border-t border-[var(--border)] p-3.5"
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={tr('Write a message...', 'মেসেজ লিখুন...')}
                  className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="flex h-10 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--brand-ink)] hover:bg-[var(--brand-dark)] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" /> {tr('Send', 'পাঠান')}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesInner />
    </Suspense>
  );
}
