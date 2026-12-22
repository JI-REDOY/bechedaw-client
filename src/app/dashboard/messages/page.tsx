'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCheck,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { getStoredJwt } from '@/lib/auth-client';
import { toBanglaDigits } from '@/lib/i18n';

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

function formatShortTime(iso: string | undefined, bn: boolean): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return bn ? 'এখনই' : 'Now';
  if (diffMin < 60) return bn ? `${toBanglaDigits(diffMin)}মি` : `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return bn ? `${toBanglaDigits(diffHr)}ঘ` : `${diffHr}h`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return bn ? 'গতকাল' : 'Yest';
  return d.toLocaleDateString(bn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' });
}

function getDateGroupLabel(iso: string, bn: boolean): string {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return bn ? 'আজ' : 'Today';
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return bn ? 'গতকাল' : 'Yesterday';
  return d.toLocaleDateString(bn ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

function MessagesInner() {
  const { user } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();
  const isBn = lang === 'bn';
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
  const [convSearch, setConvSearch] = useState('');
  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread' | 'support'>('all');
  const [startingSupport, setStartingSupport] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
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
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      auth: (cb) => cb({ token: getStoredJwt() }),
    });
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

  const sendMessage = async () => {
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
      if (composerRef.current) {
        composerRef.current.style.height = 'auto';
      }
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage();
  };

  const handleComposerChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`;
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const applyQuickReply = (msg: string) => {
    setText(msg);
    composerRef.current?.focus();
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
  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const supportCount = conversations.filter((c) => c.type === 'admin_seller').length;
  const filteredConvs = conversations.filter((conv) => {
    const isUnread = conv._id !== activeId && (conv.unreadCount || 0) > 0;
    if (inboxFilter === 'unread' && !isUnread) return false;
    if (inboxFilter === 'support' && conv.type !== 'admin_seller') return false;
    const q = convSearch.trim().toLowerCase();
    if (!q) return true;
    const display = getConvDisplay(conv);
    return `${display.title} ${display.subtitle} ${conv.lastMessage || ''}`.toLowerCase().includes(q);
  });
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
      <div className="grid h-[calc(100dvh-150px)] min-h-[440px] grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_18px_48px_-24px_rgba(13,75,63,0.24)] sm:rounded-[26px] lg:h-[calc(100vh-104px)] lg:grid-cols-12">
        {/* Conversations List */}
        <div
          className={`flex min-h-0 flex-col border-[var(--border-soft)] bg-gradient-to-b from-[var(--surface)] via-[var(--surface)] to-[var(--band)]/35 lg:col-span-4 lg:flex lg:border-r ${
            mobileShowThread ? 'hidden' : 'flex h-full'
          }`}
        >
          <div className="shrink-0 space-y-2.5 border-b border-[var(--border-soft)] bg-[var(--surface)]/95 px-3.5 pb-3 pt-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-display text-[13.5px] font-extrabold tracking-tight text-[var(--ink)]">
                  {tr('Chats', 'চ্যাটসমূহ')}
                </span>
                <span className="rounded-full bg-[var(--band)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--muted)] tabular-nums">
                  {conversations.length}
                </span>
                {totalUnread > 0 && (
                  <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--brand)] px-1.5 text-[10px] font-extrabold text-[var(--brand-ink)] tabular-nums shadow-xs">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--brand)] px-3 text-[11px] font-extrabold text-[var(--brand-ink)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.97]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  {tr('Message Seller', 'সেলারকে মেসেজ')}
                </button>
              )}

              {isSeller && (
                <button
                  type="button"
                  disabled={startingSupport}
                  onClick={() => void openAdminSellerChat()}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--brand)] px-3 text-[11px] font-extrabold text-[var(--brand-ink)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.97] disabled:opacity-60"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {tr('Message Admin', 'অ্যাডমিনকে মেসেজ')}
                </button>
              )}
            </div>

            {conversations.length > 0 && (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
                  <input
                    value={convSearch}
                    onChange={(e) => setConvSearch(e.target.value)}
                    placeholder={tr('Search chats, people, items…', 'চ্যাট, নাম বা পণ্য খুঁজুন…')}
                    className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--band)]/80 pl-9 pr-8 text-[12.5px] font-medium text-[var(--ink)] placeholder:text-[var(--subtle)] outline-none transition focus:border-[var(--brand)] focus:bg-[var(--surface)]"
                  />
                  {convSearch && (
                    <button
                      type="button"
                      onClick={() => setConvSearch('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {(totalUnread > 0 || supportCount > 0) && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {(
                      [
                        { id: 'all', label: tr('All', 'সব') },
                        ...(totalUnread > 0
                          ? [{ id: 'unread', label: tr(`Unread (${totalUnread})`, `অপঠিত (${totalUnread})`) }]
                          : []),
                        ...(supportCount > 0
                          ? [{ id: 'support', label: isAdmin ? tr('Sellers', 'সেলার') : tr('Admin', 'অ্যাডমিন') }]
                          : []),
                      ] as Array<{ id: 'all' | 'unread' | 'support'; label: string }>
                    ).map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setInboxFilter(chip.id)}
                        className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                          inboxFilter === chip.id
                            ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                            : 'border border-[var(--border-soft)] bg-[var(--band)] text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="thin-scroll flex-1 overflow-y-auto overscroll-contain">
            {filteredConvs.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center text-sm text-[var(--muted)]">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--band)] text-[var(--brand-text)]">
                  <MessageSquare className="h-6 w-6" />
                </div>
                <p className="font-bold text-[var(--ink)]">
                  {conversations.length === 0
                    ? tr('No messages yet', 'এখনো কোনো মেসেজ নেই')
                    : tr('No matching chats', 'কোনো মিল পাওয়া যায়নি')}
                </p>
                <p className="mt-1 max-w-[230px] text-xs">
                  {conversations.length > 0
                    ? tr('Try another keyword or switch filter back to All.', 'অন্য কিছু লিখে খুঁজুন অথবা সব চ্যাট দেখুন।')
                    : isAdmin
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
              filteredConvs.map((conv) => {
                const display = getConvDisplay(conv);
                const isSelected = conv._id === activeId;
                const unread = isSelected ? 0 : conv.unreadCount || 0;
                const isUnread = unread > 0;
                const timeLabel = formatShortTime(conv.lastMessageAt, isBn);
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
                    className={`relative flex w-full cursor-pointer items-center gap-3 border-b border-[var(--border-soft)]/70 px-3.5 py-3 text-left transition-all active:scale-[0.992] ${
                      isSelected
                        ? 'bg-gradient-to-r from-[var(--brand-soft)]/90 via-[var(--brand-soft)]/50 to-transparent shadow-[inset_3px_0_0_var(--brand)]'
                        : isUnread
                          ? 'bg-[var(--brand-soft)]/30 shadow-[inset_3px_0_0_var(--honey)] hover:bg-[var(--brand-soft)]/50'
                          : 'hover:bg-[var(--surface-soft)]/80'
                    }`}
                  >
                    {display.isSupport ? (
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand)] text-[#F6CA70] shadow-xs">
                        {isAdmin ? (
                          <Store className="h-5 w-5 text-[var(--brand-ink)]" />
                        ) : (
                          <ShieldCheck className="h-5 w-5" />
                        )}
                        {isUnread && (
                          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-[#F2B142]" />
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
                          className={`h-12 w-12 rounded-2xl object-cover ${
                            isUnread ? 'ring-2 ring-[var(--brand)]/60 ring-offset-1 ring-offset-[var(--surface)]' : ''
                          }`}
                        />
                        {isUnread && (
                          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-[var(--brand)]" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={`truncate text-[13.5px] text-[var(--ink)] ${
                              isUnread ? 'font-extrabold' : 'font-bold'
                            }`}
                          >
                            {display.title}
                          </span>
                          {display.isSupport && (
                            <span className="shrink-0 rounded-full bg-[var(--honey-soft)] px-1.5 py-[1px] text-[9px] font-extrabold uppercase text-[#6B4300] dark:text-[#F6CA70]">
                              {isAdmin ? tr('Seller', 'সেলার') : tr('Admin', 'অ্যাডমিন')}
                            </span>
                          )}
                        </div>
                        {timeLabel && (
                          <span
                            className={`shrink-0 text-[10px] tabular-nums ${
                              isUnread
                                ? 'font-extrabold text-[var(--brand-text)]'
                                : 'font-semibold text-[var(--subtle)]'
                            }`}
                          >
                            {timeLabel}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[11px] font-semibold text-[var(--brand-text)]">
                            {display.subtitle}
                          </div>
                          <div
                            className={`truncate text-[12px] ${
                              isUnread ? 'font-bold text-[var(--ink)]' : 'text-[var(--muted)]'
                            }`}
                          >
                            {conv.lastMessage || tr('Conversation started', 'কথোপকথন শুরু হয়েছে')}
                          </div>
                        </div>
                        {isUnread && (
                          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] px-1.5 text-[10px] font-extrabold text-[var(--brand-ink)] shadow-xs tabular-nums">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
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
              <div className="shrink-0 border-b border-[var(--border-soft)] bg-[var(--surface)]/95 backdrop-blur-md">
                <div className="flex items-center gap-2.5 px-3 py-2.5 sm:px-5 sm:py-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Back to conversations"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--ink)] shadow-xs transition active:scale-95 lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="relative shrink-0">
                    {activeDisplay.isSupport ? (
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D4B3F] to-[#136656] text-[#F6CA70] shadow-xs sm:h-11 sm:w-11">
                        {isAdmin ? (
                          <Store className="h-4.5 w-4.5 text-white" />
                        ) : (
                          <ShieldCheck className="h-4.5 w-4.5" />
                        )}
                      </div>
                    ) : (
                      <img
                        src={
                          activeConv.listingId?.images?.[0] ||
                          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=120&q=80'
                        }
                        alt=""
                        className="h-10 w-10 rounded-2xl border border-[var(--border)] object-cover shadow-xs sm:h-11 sm:w-11"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-[#2AAD80]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display truncate text-[14px] font-extrabold tracking-tight text-[var(--ink)] sm:text-[15px]">
                        {activeDisplay.title}
                      </span>
                      {activeConv.type === 'admin_seller' && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--honey-soft)] px-2 py-0.5 text-[9.5px] font-bold text-[#6B4300] dark:text-[#F6CA70]">
                          <ShieldCheck className="h-2.5 w-2.5" />
                          {isAdmin
                            ? tr('Alias hidden', 'নাম গোপন')
                            : tr('Verified Admin', 'ভেরিফায়েড অ্যাডমিন')}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                      <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#219C73] dark:text-[#46D2B2]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2AAD80]" />
                        {tr('Live', 'লাইভ')}
                      </span>
                      <span className="text-[var(--border)]">·</span>
                      <span className="truncate font-medium text-[var(--muted)]">
                        {activeDisplay.subtitle}
                      </span>
                    </div>
                  </div>
                  {activeConv.listingId?._id && (
                    <a
                      href={`/listings/${activeConv.listingId._id}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--brand-soft)] px-2.5 text-[11px] font-bold text-[var(--brand-text)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] sm:px-3"
                      title={tr('View listing', 'পণ্য দেখুন')}
                      aria-label={tr('View listing', 'পণ্য দেখুন')}
                    >
                      <span className="hidden sm:inline">{tr('View Item', 'পণ্য দেখুন')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {/* Compact Pinned Listing Context Strip */}
                {activeConv.listingId?._id && activeConv.listingId.price && (
                  <a
                    href={`/listings/${activeConv.listingId._id}`}
                    className="mx-3 mb-2.5 flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--border)]/80 bg-gradient-to-r from-[var(--band)]/90 to-[var(--surface)] px-3 py-2 text-xs transition hover:border-[var(--brand)]/40 sm:mx-5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={
                          activeConv.listingId.images?.[0] ||
                          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=120&q=80'
                        }
                        alt=""
                        className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-black/5"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-bold text-[var(--ink)]">
                          {activeConv.listingId.title}
                        </div>
                        <div className="text-[10px] font-medium text-[var(--muted)]">
                          {tr('Chatting about this listing', 'এই পণ্য নিয়ে কথা চলছে')}
                        </div>
                      </div>
                    </div>
                    <span className="font-price shrink-0 rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-extrabold text-[#0D4B3F] shadow-xs ring-1 ring-[var(--border)] dark:text-[#5CE0C1]">
                      {formatPrice(activeConv.listingId.price)}
                    </span>
                  </a>
                )}
              </div>

              <div
                className="thin-scroll relative flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5"
                style={{
                  backgroundImage:
                    'radial-gradient(ellipse 55% 42% at 6% 8%, rgba(42, 173, 128, 0.08), transparent 70%), radial-gradient(ellipse 52% 45% at 94% 92%, rgba(19, 102, 86, 0.075), transparent 70%), radial-gradient(color-mix(in srgb, var(--border) 62%, transparent) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 100% 100%, 22px 22px',
                  backgroundColor: 'color-mix(in srgb, var(--band) 48%, var(--surface))',
                }}
              >
                {messages.length === 0 && activeConv.type === 'admin_seller' && (
                  <div className="mx-auto my-6 max-w-sm rounded-[22px] border border-[var(--border)] bg-[var(--surface)]/95 px-5 py-4 text-center text-xs leading-relaxed text-[var(--muted)] shadow-[0_10px_30px_-18px_rgba(13,75,63,0.22)] backdrop-blur-sm">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <p className="font-bold text-[var(--ink)]">
                      {tr('Private Support Channel', 'সুরক্ষিত সাপোর্ট চ্যানেল')}
                    </p>
                    <p className="mt-1">
                      {isAdmin
                        ? tr(
                            'Start messaging this seller directly. They will only see your anonymous alias (Admin 1 / Admin 2).',
                            'সরাসরি এই সেলারকে মেসেজ পাঠান। তিনি শুধু আপনার ছদ্মনাম (Admin 1 / Admin 2) দেখতে পাবেন।',
                          )
                        : tr(
                            'Send any question or issue directly to Bechedaw Admin. Our team responds as Admin 1, Admin 2, etc.',
                            'যেকোনো সমস্যা বা প্রশ্ন সরাসরি অ্যাডমিনকে জানান। আমাদের টিম Admin 1, Admin 2 হিসেবে রিপ্লাই দেবে।',
                          )}
                    </p>
                  </div>
                )}

                {messages.length === 0 && activeConv.type !== 'admin_seller' && (
                  <div className="mx-auto my-6 max-w-xs rounded-[22px] border border-[var(--border)] bg-[var(--surface)]/95 px-5 py-4 text-center text-xs text-[var(--muted)] shadow-[0_10px_30px_-18px_rgba(13,75,63,0.2)] backdrop-blur-sm">
                    <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                      <Clock className="h-4 w-4" />
                    </div>
                    <p className="font-bold text-[var(--ink)]">
                      {tr('Start the conversation', 'কথোপকথন শুরু করুন')}
                    </p>
                    <p className="mt-1">
                      {tr('Ask about condition, pickup location, or best price.', 'পণ্যের অবস্থা, লোকেশন বা দাম নিয়ে সরাসরি কথা বলুন।')}
                    </p>
                  </div>
                )}

                {messages.map((m, idx) => {
                  const mine = m.senderId?._id === user?._id;
                  const prev = idx > 0 ? messages[idx - 1] : null;
                  const next = idx < messages.length - 1 ? messages[idx + 1] : null;
                  const showDateSep =
                    !prev ||
                    new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
                  const sameSenderAsPrev =
                    Boolean(prev) && !showDateSep && prev?.senderId?._id === m.senderId?._id;
                  const sameSenderAsNext =
                    Boolean(next) &&
                    new Date(next!.createdAt).toDateString() === new Date(m.createdAt).toDateString() &&
                    next?.senderId?._id === m.senderId?._id;

                  const isAdminSender = m.senderId?.role === 'admin' || m.senderId?.isMaskedAdmin;
                  const senderBadge =
                    isAdminSender && activeConv.type === 'admin_seller' && !sameSenderAsPrev
                      ? m.senderId?.name || 'Admin'
                      : null;
                  const otherInitials = (m.senderId?.name || activeDisplay.title || 'U')
                    .slice(0, 1)
                    .toUpperCase();

                  return (
                    <React.Fragment key={m._id}>
                      {showDateSep && (
                        <div className="my-3.5 flex justify-center">
                          <span className="rounded-full border border-[var(--border)]/80 bg-[var(--surface)]/92 px-3 py-1 text-[10px] font-bold tracking-wide text-[var(--muted)] shadow-xs backdrop-blur-md">
                            {getDateGroupLabel(m.createdAt, isBn)}
                          </span>
                        </div>
                      )}
                      <motion.div
                        initial={{ opacity: 0, y: 5, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        className={`flex items-end gap-1.5 ${mine ? 'justify-end' : 'justify-start'} ${
                          sameSenderAsPrev ? 'mt-0.5' : 'mt-3'
                        }`}
                      >
                        {!mine && (
                          <div className="w-6 shrink-0">
                            {!sameSenderAsNext &&
                              (activeDisplay.isSupport ? (
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand)] text-[9px] font-bold text-[#F6CA70] shadow-xs">
                                  <ShieldCheck className="h-3 w-3" />
                                </span>
                              ) : m.senderId?.profileImage ? (
                                <img
                                  src={m.senderId.profileImage}
                                  alt=""
                                  className="h-6 w-6 rounded-full border border-[var(--border)] object-cover"
                                />
                              ) : (
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[10px] font-extrabold text-[var(--brand-text)]">
                                  {otherInitials}
                                </span>
                              ))}
                          </div>
                        )}
                        <div
                          className={`max-w-[82%] px-3.5 py-2 text-[13.5px] sm:max-w-[70%] sm:px-4 sm:py-2.5 sm:text-[14px] ${
                            mine
                              ? `bg-gradient-to-br from-[#0D4B3F] to-[#136656] text-white shadow-[0_6px_18px_-8px_rgba(13,75,63,0.55)] dark:from-[#1A7966] dark:to-[#136656] ${
                                  sameSenderAsNext
                                    ? 'rounded-[20px] rounded-br-[6px]'
                                    : 'rounded-[20px] rounded-br-[4px]'
                                }`
                              : `border border-[var(--border)]/90 bg-[var(--surface)] text-[var(--ink)] shadow-[0_3px_12px_-6px_rgba(16,37,33,0.12)] ${
                                  sameSenderAsNext
                                    ? 'rounded-[20px] rounded-bl-[6px]'
                                    : 'rounded-[20px] rounded-bl-[4px]'
                                }`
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
                          <p className="leading-[1.5] break-words whitespace-pre-wrap">{m.text}</p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[9.5px] font-medium tabular-nums ${
                              mine ? 'text-white/75' : 'text-[var(--subtle)]'
                            }`}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {mine && <CheckCheck className="h-3 w-3 opacity-85" />}
                          </div>
                        </div>
                      </motion.div>
                    </React.Fragment>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Quick-Reply Chips + Elevated Floating Composer Dock */}
              <div className="shrink-0 border-t border-[var(--border-soft)] bg-[var(--surface)]/95 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md sm:px-4 sm:py-3">
                {activeConv.type !== 'admin_seller' && messages.length <= 2 && (
                  <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <Sparkles className="h-3 w-3 shrink-0 text-[#F2B142]" />
                    {[
                      tr('Is this still available?', 'এটা কি এখনো আছে?'),
                      tr('What is your best price?', 'শেষ দাম কত?'),
                      tr('Can we meet to check it?', 'সরাসরি দেখে নেওয়া যাবে?'),
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => applyQuickReply(chip)}
                        className="shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--band)]/85 px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] active:scale-95"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleSend}
                  className="flex items-end gap-2 rounded-[26px] border border-[var(--border)] bg-[var(--band)]/80 p-1.5 pl-4 shadow-[inset_0_1px_2px_rgba(16,37,33,0.04)] transition focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)] focus-within:ring-4 focus-within:ring-[var(--brand)]/10"
                >
                  <textarea
                    ref={composerRef}
                    rows={1}
                    value={text}
                    onChange={handleComposerChange}
                    onKeyDown={handleComposerKeyDown}
                    placeholder={tr('Write a message…', 'মেসেজ লিখুন…')}
                    className="max-h-[108px] min-h-[38px] min-w-0 flex-1 resize-none bg-transparent py-2 text-[13.5px] leading-snug text-[var(--ink)] placeholder:text-[var(--subtle)] outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={sending || !text.trim()}
                    aria-label={tr('Send message', 'মেসেজ পাঠান')}
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gradient-to-br from-[#0D4B3F] to-[#136656] text-sm font-bold text-white shadow-[0_6px_16px_-6px_rgba(13,75,63,0.5)] transition hover:brightness-110 active:scale-95 disabled:opacity-40 sm:w-auto sm:px-4"
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">{tr('Send', 'পাঠান')}</span>
                  </button>
                </form>
                <div className="mt-1.5 hidden items-center justify-between px-2 text-[10px] text-[var(--subtle)] sm:flex">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-2.5 w-2.5 text-[var(--brand-text)]" />
                    {tr('Protected live chat · Keep payments on Bechedaw.com', 'সুরক্ষিত লাইভ চ্যাট · পেমেন্ট Bechedaw.com-এই করুন')}
                  </span>
                  <span>{tr('Enter to send · Shift+Enter new line', 'Enter = পাঠান · Shift+Enter = নতুন লাইন')}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Admin Searchable Seller Picker Modal */}
      {pickerOpen && isAdmin && (
        <div
          onClick={() => setPickerOpen(false)}
          className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/55 backdrop-blur-[3px] sm:items-center sm:p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)] sm:max-h-[80vh] sm:rounded-[22px]"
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
