'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import {
  ArrowLeft,
  MessageSquare,
  MessageSquarePlus,
  Search,
  Send,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

interface ChatParticipant {
  _id: string;
  name: string;
  adminAlias?: string;
  businessName?: string;
  profileImage?: string;
  role?: string;
  isMaskedAdmin?: boolean;
}

interface ChatConversation {
  _id: string;
  type?: 'listing' | 'admin_seller';
  listingId?: { _id: string; title: string; images?: string[]; price?: number } | null;
  sellerId?: string | null;
  participants: ChatParticipant[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount?: number;
}

interface ChatMessage {
  _id: string;
  conversationId: string;
  senderId: ChatParticipant;
  text: string;
  createdAt: string;
}

interface SellerOption {
  _id: string;
  name: string;
  businessName?: string;
  email: string;
  profileImage?: string;
  sellerStatus?: string;
  isIdentityVerified?: boolean;
}

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

function MessagesInner() {
  const { user } = useAuth();
  const { tr, formatPrice } = useLanguage();
  const searchParams = useSearchParams();
  const initialConv = searchParams.get('conv');
  const initialListingId = searchParams.get('listingId');
  const initialSellerId = searchParams.get('sellerId');

  const isAdmin = user?.role === 'admin';
  const isSeller = user?.role === 'seller';

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConv);
  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(initialConv || initialListingId || initialSellerId),
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  // Admin seller picker state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sellerList, setSellerList] = useState<SellerOption[]>([]);
  const [sellerSearch, setSellerSearch] = useState('');
  const [startingSupport, setStartingSupport] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<string | null>(null);
  const conversationsRef = useRef<ChatConversation[]>([]);
  const seenLiveMsgIdsRef = useRef<Set<string>>(new Set());
  const startedListingRef = useRef<string | null>(null);
  const startedSellerRef = useRef<string | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    conversationsRef.current = conversations;
    const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bechedaw:chat-unread', { detail: totalUnread }));
    }
  }, [conversations]);

  const loadConvs = useCallback(async (preferId?: string | null) => {
    try {
      const res = await apiFetch<{ success: boolean; data: ChatConversation[] }>(
        '/chat/conversations',
      );
      const list = res.data || [];
      setConversations(list);
      if (preferId) {
        setActiveId(preferId);
        setMobileShowThread(true);
      } else {
        setActiveId((cur) => cur || list[0]?._id || null);
      }
    } catch {
      // ignore
    }
  }, []);

  const openAdminSellerChat = useCallback(
    async (sellerId?: string) => {
      setStartingSupport(true);
      try {
        const res = await apiFetch<{ success: boolean; data: ChatConversation }>(
          '/chat/admin-seller',
          {
            method: 'POST',
            body: JSON.stringify(sellerId ? { sellerId } : {}),
          },
        );
        setPickerOpen(false);
        await loadConvs(res.data._id);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not open support chat');
      } finally {
        setStartingSupport(false);
      }
    },
    [loadConvs],
  );

  useEffect(() => {
    if (!user) return;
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
    } else if (initialSellerId && isAdmin && startedSellerRef.current !== initialSellerId) {
      startedSellerRef.current = initialSellerId;
      void openAdminSellerChat(initialSellerId);
    } else {
      void loadConvs(initialConv);
    }
  }, [user, initialListingId, initialSellerId, initialConv, isAdmin, loadConvs, openAdminSellerChat]);

  useEffect(() => {
    if (!pickerOpen || !isAdmin) return;
    apiFetch<{ success: boolean; data: SellerOption[] }>('/chat/sellers')
      .then((res) => setSellerList(res.data || []))
      .catch(() => setSellerList([]));
  }, [pickerOpen, isAdmin]);

  useEffect(() => {
    if (!user) return;
    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;

    const joinRooms = () => {
      socket.emit('user:join', user._id);
      if (activeIdRef.current) {
        socket.emit('chat:join', activeIdRef.current);
      }
    };

    if (socket.connected) joinRooms();
    socket.on('connect', joinRooms);

    const handleIncomingMessage = (msg: ChatMessage) => {
      if (!msg?._id) return;
      if (seenLiveMsgIdsRef.current.has(msg._id)) return;
      seenLiveMsgIdsRef.current.add(msg._id);
      if (seenLiveMsgIdsRef.current.size > 300) {
        const first = seenLiveMsgIdsRef.current.values().next().value;
        if (first) seenLiveMsgIdsRef.current.delete(first);
      }

      const isActive = msg.conversationId === activeIdRef.current;
      const isFromOther = String(msg.senderId?._id) !== String(user._id);

      if (isActive) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        if (isFromOther) {
          void apiFetch(`/chat/conversations/${msg.conversationId}/read`, { method: 'PATCH' }).catch(
            () => undefined,
          );
        }
      }

      const exists = conversationsRef.current.some((c) => c._id === msg.conversationId);
      if (!exists) {
        // Brand-new conversation started by someone else — pull it into the sidebar instantly!
        void loadConvs();
        return;
      }

      setConversations((prev) => {
        const updated = prev.map((c) =>
          c._id === msg.conversationId
            ? {
                ...c,
                lastMessage: msg.text,
                lastMessageAt: msg.createdAt,
                unreadCount: isActive ? 0 : isFromOther ? (c.unreadCount || 0) + 1 : c.unreadCount || 0,
              }
            : c,
        );
        return [...updated].sort(
          (a, b) =>
            new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime(),
        );
      });
    };

    socket.on('chat:message', (msg: ChatMessage) => {
      handleIncomingMessage(msg);
    });

    socket.on('chat:notification', (payload: { conversationId: string; message?: ChatMessage }) => {
      if (payload?.message) {
        handleIncomingMessage(payload.message);
      } else {
        void loadConvs();
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user, loadConvs]);

  useEffect(() => {
    if (!activeId) return;
    socketRef.current?.emit('chat:join', activeId);
    setConversations((prev) =>
      prev.map((c) => (c._id === activeId && (c.unreadCount || 0) > 0 ? { ...c, unreadCount: 0 } : c)),
    );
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
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeId
            ? { ...c, lastMessage: res.data.text, lastMessageAt: res.data.createdAt }
            : c,
        ),
      );
      setText('');
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c._id === activeId);

  const getConvDisplay = (conv: ChatConversation) => {
    if (conv.type === 'admin_seller') {
      if (isAdmin) {
        const seller =
          conv.participants.find((p) => p.role === 'seller' || !p.isMaskedAdmin) ||
          conv.participants[0];
        return {
          title: seller?.businessName || seller?.name || tr('Seller', 'সেলার'),
          subtitle: tr('Admin ↔ Seller Direct', 'অ্যাডমিন ↔ সেলার ডিরেক্ট'),
          isSupport: true,
        };
      }
      return {
        title: tr('Bechedaw Admin Support', 'Bechedaw অ্যাডমিন সাপোর্ট'),
        subtitle: tr('Admin identity protected', 'অ্যাডমিনের নাম গোপন থাকে'),
        isSupport: true,
      };
    }
    const other = conv.participants.find((p) => p._id !== user?._id) || conv.participants[0];
    return {
      title: other?.businessName || other?.name || tr('Member', 'সদস্য'),
      subtitle: conv.listingId?.title || tr('Listing Chat', 'লিস্টিং চ্যাট'),
      isSupport: false,
    };
  };

  const activeDisplay = activeConv ? getConvDisplay(activeConv) : null;
  const filteredSellers = sellerList.filter((s) => {
    const q = sellerSearch.trim().toLowerCase();
    if (!q) return true;
    return `${s.name} ${s.businessName || ''} ${s.email}`.toLowerCase().includes(q);
  });

  return (
    <DashboardShell
      roleScope="any"
      title={tr('Real-Time Messages', 'রিয়েল-টাইম মেসেজ')}
      subtitle={
        isAdmin
          ? tr(
              'Direct admin ↔ seller chat (your real name stays hidden as Admin 1 / Admin 2)',
              'সেলারদের সাথে সরাসরি চ্যাট (আপনার আসল নাম Admin 1 / Admin 2 হিসেবে গোপন থাকবে)',
            )
          : isSeller
            ? tr(
                'Live buyer chats & direct private support with Bechedaw Admin',
                'ক্রেতাদের সাথে চ্যাট ও Bechedaw অ্যাডমিনের সাথে সরাসরি যোগাযোগ',
              )
            : tr(
                'Live buyer & seller chat powered by Socket.io',
                'ক্রেতা ও বিক্রেতার সাথে সরাসরি লাইভ চ্যাট',
              )
      }
    >
      <div className="grid h-[calc(100vh-164px)] min-h-[460px] grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] lg:h-[calc(100vh-104px)] lg:grid-cols-12">
        {/* Conversations List */}
        <div
          className={`thin-scroll overflow-y-auto border-[var(--border-soft)] lg:col-span-4 lg:block lg:border-r ${
            mobileShowThread ? 'hidden' : 'block'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-soft)] bg-[var(--surface-soft)] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                {tr(`Inbox (${conversations.length})`, `ইনবক্স (${conversations.length})`)}
              </span>
              {(() => {
                const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
                if (totalUnread <= 0) return null;
                return (
                  <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--brand)] px-1.5 text-[10px] font-extrabold text-[var(--brand-ink)] tabular-nums">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                );
              })()}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand)] px-2.5 py-1 text-[10.5px] font-extrabold text-[var(--brand-ink)] transition hover:bg-[var(--brand-dark)]"
              >
                <MessageSquarePlus className="h-3 w-3" />
                {tr('Message Seller', 'সেলারকে মেসেজ')}
              </button>
            )}

            {isSeller && (
              <button
                type="button"
                disabled={startingSupport}
                onClick={() => void openAdminSellerChat()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand)] px-2.5 py-1 text-[10.5px] font-extrabold text-[var(--brand-ink)] transition hover:bg-[var(--brand-dark)] disabled:opacity-60"
              >
                <ShieldCheck className="h-3 w-3" />
                {tr('Message Admin', 'অ্যাডমিনকে মেসেজ')}
              </button>
            )}
          </div>

          {conversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">
              <MessageSquare className="mx-auto h-8 w-8 text-[var(--subtle)]" />
              <p className="mt-2 font-semibold">{tr('No messages yet', 'এখনো কোনো মেসেজ নেই')}</p>
              <p className="mt-1 text-xs">
                {isAdmin
                  ? tr(
                      'Tap “Message Seller” above to start a direct chat.',
                      'যেকোনো সেলারকে মেসেজ দিতে উপরের “সেলারকে মেসেজ” বাটনে ক্লিক করুন।',
                    )
                  : isSeller
                    ? tr(
                        'Chat with buyers on your listings or tap “Message Admin” for help.',
                        'ক্রেতাদের সাথে চ্যাট করুন বা সাহায্যের জন্য “অ্যাডমিনকে মেসেজ” বাটনে ক্লিক করুন।',
                      )
                    : tr(
                        'Click “Message Seller” on any listing to start chatting.',
                        'চ্যাট শুরু করতে যেকোনো পণ্যে “মেসেজ দিন” বাটনে ক্লিক করুন।',
                      )}
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const display = getConvDisplay(conv);
              const isSelected = conv._id === activeId;
              const unread = isSelected ? 0 : conv.unreadCount || 0;
              const isUnread = unread > 0;
              return (
                <button
                  key={conv._id}
                  type="button"
                  onClick={() => {
                    setActiveId(conv._id);
                    setMobileShowThread(true);
                    if (isUnread) {
                      setConversations((prev) =>
                        prev.map((c) => (c._id === conv._id ? { ...c, unreadCount: 0 } : c)),
                      );
                    }
                  }}
                  className={`relative flex w-full cursor-pointer items-center gap-3 border-b border-[var(--border-soft)] p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[var(--brand-soft)]/70'
                      : isUnread
                        ? 'border-l-[3px] border-l-[var(--brand)] bg-[var(--brand-soft)]/35 hover:bg-[var(--brand-soft)]/50'
                        : 'hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  {display.isSupport ? (
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-[#F6CA70] shadow-xs">
                      {isAdmin ? (
                        <Store className="h-5 w-5 text-[var(--brand-ink)]" />
                      ) : (
                        <ShieldCheck className="h-5 w-5" />
                      )}
                      {isUnread && (
                        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] bg-[#F2B142]" />
                      )}
                    </div>
                  ) : (
                    <div className="relative shrink-0">
                      <img
                        src={
                          conv.listingId?.images?.[0] ||
                          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=120&q=80'
                        }
                        alt=""
                        className="h-11 w-11 rounded-xl object-cover"
                      />
                      {isUnread && (
                        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] bg-[var(--brand)]" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={`truncate text-sm text-[var(--ink)] ${
                            isUnread ? 'font-extrabold' : 'font-bold'
                          }`}
                        >
                          {display.title}
                        </span>
                        {display.isSupport && (
                          <span className="shrink-0 rounded-full bg-[var(--honey-soft)] px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-[#6B4300] dark:text-[#F6CA70]">
                            {isAdmin ? tr('Seller', 'সেলার') : tr('Admin', 'অ্যাডমিন')}
                          </span>
                        )}
                      </div>
                      {isUnread && (
                        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] px-1.5 text-[10px] font-extrabold text-[var(--brand-ink)] shadow-xs tabular-nums">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs font-medium text-[var(--brand-text)]">
                      {display.subtitle}
                    </div>
                    <div
                      className={`truncate text-xs ${
                        isUnread
                          ? 'font-bold text-[var(--ink)]'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {conv.lastMessage || tr('Conversation started', 'কথোপকথন শুরু হয়েছে')}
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
          {!activeConv || !activeDisplay ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-sm text-[var(--muted)]">
              <MessageSquare className="mb-2 h-8 w-8 text-[var(--subtle)]" />
              {tr('Select a conversation to start messaging.', 'মেসেজ করতে একটি কথোপকথন বেছে নিন।')}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5 border-b border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-extrabold text-[var(--ink)]">
                      {activeDisplay.title}
                    </span>
                    {activeConv.type === 'admin_seller' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-text)]">
                        <ShieldCheck className="h-3 w-3" />
                        {isAdmin
                          ? tr('Name hidden as Admin 1 / Admin 2', 'আপনার নাম গোপন থাকবে')
                          : tr('Verified Admin Channel', 'অ্যাডমিন সাপোর্ট চ্যানেল')}
                      </span>
                    )}
                  </div>
                  {activeConv.listingId?.price ? (
                    <div className="font-price text-xs font-bold text-[var(--brand-text)]">
                      {formatPrice(activeConv.listingId.price)}
                    </div>
                  ) : (
                    <div className="truncate text-[11px] font-semibold text-[var(--muted)]">
                      {activeDisplay.subtitle}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5 thin-scroll">
                {messages.length === 0 && activeConv.type === 'admin_seller' && (
                  <div className="mx-auto max-w-sm rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-center text-xs text-[var(--muted)]">
                    {isAdmin
                      ? tr(
                          'Start messaging this seller directly. They will only see your anonymous alias (Admin 1 / Admin 2).',
                          'সরাসরি এই সেলারকে মেসেজ পাঠান। তিনি শুধু আপনার ছদ্মনাম (Admin 1 / Admin 2) দেখতে পাবেন।',
                        )
                      : tr(
                          'Send any question or issue directly to Bechedaw Admin. Our team responds as Admin 1, Admin 2, etc.',
                          'যেকোনো সমস্যা বা প্রশ্ন সরাসরি অ্যাডমিনকে জানান। আমাদের টিম Admin 1, Admin 2 হিসেবে রিপ্লাই দেবে।',
                        )}
                  </div>
                )}

                {messages.map((m) => {
                  const mine = m.senderId?._id === user?._id;
                  const isAdminSender = m.senderId?.role === 'admin' || m.senderId?.isMaskedAdmin;
                  const senderBadge =
                    isAdminSender && activeConv.type === 'admin_seller'
                      ? m.senderId?.name || 'Admin'
                      : null;

                  return (
                    <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm sm:max-w-[74%] ${
                          mine
                            ? 'rounded-br-sm bg-[var(--brand)] text-[var(--brand-ink)]'
                            : 'rounded-bl-sm border border-[var(--border)] bg-[var(--band)] text-[var(--ink)]'
                        }`}
                      >
                        {senderBadge && (
                          <div
                            className={`mb-1 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider ${
                              mine ? 'text-[#F6CA70]' : 'text-[var(--brand-text)]'
                            }`}
                          >
                            <ShieldCheck className="h-3 w-3 shrink-0" />
                            <span>{senderBadge}</span>
                          </div>
                        )}
                        <p className="leading-relaxed break-words">{m.text}</p>
                        <div
                          className={`mt-1 text-[10px] ${
                            mine ? 'text-[var(--brand-ink)]/75' : 'text-[var(--muted)]'
                          }`}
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
                className="flex items-center gap-2 border-t border-[var(--border)] p-3 sm:gap-2.5 sm:p-3.5"
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={tr('Write a message...', 'মেসেজ লিখুন...')}
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--brand-ink)] hover:bg-[var(--brand-dark)] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span className="max-[400px]:hidden">{tr('Send', 'পাঠান')}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Admin Searchable Seller Picker Modal */}
      {pickerOpen && isAdmin && (
        <div
          onClick={() => setPickerOpen(false)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[3px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[80vh] w-full max-w-[440px] flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-4 py-3">
              <div>
                <h3 className="font-display text-sm font-extrabold text-[var(--ink)]">
                  {tr('Message a Seller', 'সেলারকে মেসেজ পাঠান')}
                </h3>
                <p className="text-[11px] text-[var(--muted)]">
                  {tr(
                    'Your name stays hidden as Admin 1 / Admin 2',
                    'আপনার নাম Admin 1 / Admin 2 হিসেবে গোপন থাকবে',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close seller picker"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-[var(--border-soft)] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
                <input
                  value={sellerSearch}
                  onChange={(e) => setSellerSearch(e.target.value)}
                  placeholder={tr('Search seller or shop name…', 'সেলার বা শপ খুঁজুন…')}
                  className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--band)] pl-9 pr-3 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)]"
                />
              </div>
            </div>

            <div className="thin-scroll flex-1 divide-y divide-[var(--border-soft)] overflow-y-auto">
              {filteredSellers.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--muted)]">
                  {tr('No sellers found.', 'কোনো সেলার পাওয়া যায়নি।')}
                </div>
              ) : (
                filteredSellers.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    disabled={startingSupport}
                    onClick={() => void openAdminSellerChat(s._id)}
                    className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--surface-soft)] disabled:opacity-60"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-extrabold text-[var(--brand-text)]">
                      {(s.businessName || s.name || 'S').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-[var(--ink)]">
                          {s.businessName || s.name}
                        </span>
                        {s.isIdentityVerified && (
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D99315]" />
                        )}
                      </div>
                      <div className="truncate text-[11px] text-[var(--muted)]">
                        {s.name} &middot; {s.email}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--brand-text)]">
                      {tr('Chat', 'চ্যাট')}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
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
