"use client";

import React, { useState, useEffect, useRef, useCallback, useId, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  CheckCheck,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Trophy,
  X,
  MailOpen,
  Mail,
  ArrowUpRight,
  Loader2,
  Sparkles,
  Users,
  Heart,
  UserPlus,
  Calendar,
  Award,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  actionUrl?: string;
}

function formatNotifTimestamp(iso: string): string {
  if (!iso) return "";
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    });
  } catch {
    return "";
  }
}

function resolveDefaultActionUrl(type: string, actionUrl?: string): string | undefined {
  if (actionUrl && actionUrl.trim()) return actionUrl.trim();
  if (type === "special_card_granted" || type === "special_card_revoked") return "/me/card";
  if (type === "rating_updated") return "/leaderboard";
  if (
    type === "relation" ||
    type === "relation_requested" ||
    type === "relation_invited" ||
    type === "relation_approved" ||
    type === "relation_rejected" ||
    type === "relation_ended" ||
    type === "relation_cancelled" ||
    type === "manager_added" ||
    type === "manager_removed"
  ) {
    return "/me/ecosystem";
  }
  if (type.startsWith("booking_")) return "/me/bookings";
  if (type.startsWith("verification_")) return "/me/verification";
  if (type.startsWith("achievement_")) return "/me/card";
  if (type.startsWith("tournament_")) return "/tournaments";
  return undefined;
}

function getNotifActionLabel(type: string, actionUrl?: string): string {
  const resolvedUrl = resolveDefaultActionUrl(type, actionUrl);
  if (!resolvedUrl) return "";

  if (type === "special_card_granted" || type === "special_card_revoked") {
    return "Lihat Kartu Khusus";
  }
  if (type === "rating_updated") return "Lihat Peringkat";
  if (
    type === "relation" ||
    type === "relation_requested" ||
    type === "relation_invited" ||
    type === "relation_approved" ||
    type === "relation_rejected" ||
    type === "relation_ended" ||
    type === "relation_cancelled" ||
    type === "manager_added" ||
    type === "manager_removed"
  ) {
    return "Buka Hub Ekosistem";
  }
  if (type === "profile_liked" || type === "player_connected") {
    return "Lihat Profil";
  }
  if (type.startsWith("achievement_")) {
    return "Lihat Profil";
  }
  if (type === "booking_created" || type === "booking_submitted" || type === "booking_updated") {
    return resolvedUrl.startsWith("/me/venue") ? "Kelola Booking" : "Lihat Pesanan";
  }
  if (
    type === "tournament_registered" ||
    type === "tournament_registration_updated" ||
    type === "tournament_approved" ||
    type === "tournament_rejected" ||
    type === "tournament_result"
  ) {
    if (resolvedUrl.startsWith("/me/organizer/tournaments/")) return "Kelola Turnamen";
    if (resolvedUrl.startsWith("/leaderboard")) return "Lihat Peringkat";
    return "Buka Turnamen";
  }
  if (type === "organization_rejected") return "Perbaiki Profil";
  if (type.startsWith("verification_")) {
    return resolvedUrl.startsWith("/me/card") ? "Lihat Kartu" : "Lihat Verifikasi";
  }

  if (resolvedUrl.startsWith("/me/card")) return "Lihat Kartu Khusus";
  if (resolvedUrl.startsWith("/me/organizer/tournaments/")) return "Kelola Turnamen";
  if (resolvedUrl.startsWith("/me/organizer")) return "Buka Workspace EO";
  if (resolvedUrl.startsWith("/me/venue")) return "Kelola Booking";
  if (resolvedUrl.startsWith("/me/bookings")) return "Lihat Pesanan";
  if (resolvedUrl.startsWith("/me/verification")) return "Lihat Verifikasi";
  if (resolvedUrl.startsWith("/me/ecosystem")) return "Buka Hub Ekosistem";
  if (resolvedUrl.startsWith("/leaderboard")) return "Lihat Peringkat";
  if (resolvedUrl.startsWith("/tournaments")) return "Buka Turnamen";
  return "Buka Tautan";
}

function getTypeIcon(type: string, isRead: boolean) {
  const dim = isRead ? "opacity-65" : "";

  if (type === "special_card_granted" || type === "special_card_revoked") {
    return <Sparkles className={`w-4 h-4 text-[#D8A93A] ${dim}`} aria-hidden="true" />;
  }
  if (type === "profile_liked") {
    return <Heart className={`w-4 h-4 text-[#D91147] ${dim}`} aria-hidden="true" />;
  }
  if (type === "player_connected") {
    return <UserPlus className={`w-4 h-4 text-[#38BDF8] ${dim}`} aria-hidden="true" />;
  }
  if (
    type === "relation" ||
    type === "relation_requested" ||
    type === "relation_invited" ||
    type === "relation_approved" ||
    type === "relation_rejected" ||
    type === "relation_ended" ||
    type === "relation_cancelled" ||
    type === "manager_added" ||
    type === "manager_removed"
  ) {
    const tone =
      type === "relation_rejected" ||
      type === "relation_ended" ||
      type === "relation_cancelled" ||
      type === "manager_removed"
        ? "text-[#FF6B63]"
        : "text-[#2BB673]";
    return <Users className={`w-4 h-4 ${tone} ${dim}`} aria-hidden="true" />;
  }
  if (
    type === "tournament_registered" ||
    type === "tournament_registration_updated" ||
    type === "tournament_approved" ||
    type === "tournament_rejected" ||
    type === "tournament_result" ||
    type === "rating_updated"
  ) {
    const tone = type === "tournament_rejected" ? "text-[#FF6B63]" : "text-[#D8A93A]";
    return <Trophy className={`w-4 h-4 ${tone} ${dim}`} aria-hidden="true" />;
  }
  if (type === "booking_created" || type === "booking_submitted" || type === "booking_updated") {
    return <Calendar className={`w-4 h-4 text-[#38BDF8] ${dim}`} aria-hidden="true" />;
  }
  if (type.startsWith("achievement_")) {
    const tone = type === "achievement_rejected" ? "text-[#FF6B63]" : "text-[#D8A93A]";
    return <Award className={`w-4 h-4 ${tone} ${dim}`} aria-hidden="true" />;
  }
  if (type.startsWith("verification_") || type === "verification" || type.startsWith("organization_")) {
    const tone =
      type === "organization_rejected" ||
      type === "verification_rejected" ||
      type === "verification_suspended"
        ? "text-[#FF6B63]"
        : type === "organization_approved" || type === "verification_approved"
        ? "text-[#34D399]"
        : "text-[#D8A93A]";
    return <ShieldCheck className={`w-4 h-4 ${tone} ${dim}`} aria-hidden="true" />;
  }
  if (type === "security" || type === "security_alert") {
    return <AlertTriangle className={`w-4 h-4 text-[#FF6B63] ${dim}`} aria-hidden="true" />;
  }
  if (type === "report_resolved") {
    return <CheckCircle2 className={`w-4 h-4 text-[#34D399] ${dim}`} aria-hidden="true" />;
  }
  return <Clock className={`w-4 h-4 text-[#A8ABB6] ${dim}`} aria-hidden="true" />;
}

export function NotificationPanel() {
  const router = useRouter();
  const instanceId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [busyBulk, setBusyBulk] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(
    () => notifications.filter((i) => !i.isRead).length,
    [notifications]
  );

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/me/notifications?limit=30", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.notifications && Array.isArray(data.notifications)) {
        const items: NotificationItem[] = data.notifications.map((n: any) => ({
          id: String(n.id),
          title: n.title || "Pemberitahuan",
          message: n.body || n.content || n.message || "",
          type: String(n.type || "system"),
          isRead: Boolean(n.is_read ?? n.isRead ?? false),
          readAt: n.read_at || n.readAt || null,
          createdAt: n.created_at || n.createdAt || "",
          actionUrl: n.action_url || n.actionUrl || undefined,
        }));
        setNotifications(items);
      }
    } catch {
      // Quiet fallback when offline
    }
  }, []);

  // Resolve active user ID for live Realtime subscription
  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUserId(data?.session?.user?.id || null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUserId(session?.user?.id || null);
    });

    return () => {
      mounted = false;
      authSub?.subscription?.unsubscribe();
    };
  }, []);

  // Always-active live Supabase Realtime subscription + 25s fallback poll
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 25000);
    const onFocus = () => {
      if (document.visibilityState !== "hidden") {
        fetchNotifications();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const isPlaceholder = !supabaseUrl || supabaseUrl.includes("placeholder");
    let cleanupRealtime: (() => void) | null = null;

    if (userId && !isPlaceholder) {
      const supabase = createClient();
      const channel = supabase
        .channel(`notif-bell-${userId}-${instanceId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications_queue",
            filter: `account_id=eq.${userId}`,
          },
          (payload: any) => {
            const eventType = payload?.eventType;
            const row = payload?.new;
            const p = row?.payload_jsonb || {};

            if (eventType === "INSERT" && row?.id && p?.channel === "in_app") {
              const incoming: NotificationItem = {
                id: String(row.id),
                title: p.title || "Pemberitahuan",
                message: p.body || p.content || p.message || "",
                type: String(row.type || "system"),
                isRead: Boolean(p.is_read ?? false),
                readAt: typeof p.read_at === "string" ? p.read_at : null,
                createdAt: String(row.created_at || new Date().toISOString()),
                actionUrl: resolveDefaultActionUrl(String(row.type || ""), p.actionUrl),
              };
              setNotifications((prev) => {
                if (prev.some((n) => n.id === incoming.id)) return prev;
                return [incoming, ...prev].slice(0, 30);
              });
            } else if (eventType === "UPDATE" && row?.id && p?.channel === "in_app") {
              setNotifications((prev) =>
                prev.map((n) =>
                  n.id === String(row.id)
                    ? {
                        ...n,
                        isRead: Boolean(p.is_read ?? n.isRead),
                        readAt: typeof p.read_at === "string" ? p.read_at : null,
                      }
                    : n
                )
              );
            } else if (eventType === "DELETE" && payload?.old?.id) {
              setNotifications((prev) => prev.filter((n) => n.id !== String(payload.old.id)));
            }

            fetchNotifications();
          }
        )
        .subscribe();

      cleanupRealtime = () => {
        supabase.removeChannel(channel);
      };
    }

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      if (cleanupRealtime) cleanupRealtime();
    };
  }, [fetchNotifications, userId, instanceId]);

  useEffect(() => {
    if (!isOpen) return;
    fetchNotifications();

    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, fetchNotifications]);

  const setReadState = async (id: string, nextIsRead: boolean): Promise<boolean> => {
    setBusyId(id);
    setErrorNotice(null);
    const prevList = notifications;
    const optimistic = notifications.map((n) =>
      n.id === id ? { ...n, isRead: nextIsRead } : n
    );
    setNotifications(optimistic);

    try {
      const res = await fetch("/api/me/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isRead: nextIsRead }),
      });
      if (!res.ok) {
        setNotifications(prevList);
        setErrorNotice("Gagal menyimpan status baca notifikasi.");
        return false;
      }
      return true;
    } catch {
      setNotifications(prevList);
      setErrorNotice("Gangguan jaringan saat memperbarui notifikasi.");
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await setReadState(item.id, true);
    }
    setIsOpen(false);
    const targetUrl = resolveDefaultActionUrl(item.type, item.actionUrl);
    if (targetUrl && targetUrl.startsWith("/")) {
      router.push(targetUrl);
      router.refresh();
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0 || busyBulk) return;
    setBusyBulk(true);
    setErrorNotice(null);
    const prevList = notifications;
    const nextList = notifications.map((n) => ({ ...n, isRead: true }));
    setNotifications(nextList);

    try {
      const res = await fetch("/api/me/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (!res.ok) {
        setNotifications(prevList);
        setErrorNotice("Gagal menandai seluruh notifikasi sebagai dibaca.");
      }
    } catch {
      setNotifications(prevList);
      setErrorNotice("Gangguan jaringan saat memperbarui notifikasi.");
    } finally {
      setBusyBulk(false);
    }
  };

  const readCount = notifications.length - unreadCount;
  const displayedNotifications =
    filter === "unread"
      ? notifications.filter((n) => !n.isRead)
      : filter === "read"
      ? notifications.filter((n) => n.isRead)
      : notifications;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={
          unreadCount > 0
            ? `Pemberitahuan Akun (${unreadCount} belum dibaca)`
            : "Pemberitahuan Akun"
        }
        aria-expanded={isOpen}
        className={`relative w-11 h-11 lg:w-10 lg:h-10 rounded-xl lg:rounded-lg border flex items-center justify-center transition-all active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] ${
          unreadCount > 0
            ? "bg-[#181B24] border-[#D91147]/55 text-[#F7F6F2] hover:border-[#D91147]"
            : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.1] text-[#A8ABB6] hover:text-white"
        }`}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D91147] text-white text-[11px] font-bold flex items-center justify-center border-2 border-[#0B0C10] tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Daftar Notifikasi"
          className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto top-[56px] mt-[env(safe-area-inset-top)] sm:top-auto sm:mt-2 w-auto sm:w-[420px] rounded-xl bg-[#0B0C10] border border-white/14 shadow-2xl z-50 overflow-hidden flex flex-col max-h-[80vh] sm:max-h-[540px]"
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-white/12 bg-[#14161D] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-black uppercase tracking-wide text-[#F7F6F2]">
                Notifikasi
              </span>
              {unreadCount > 0 ? (
                <span className="px-2 py-0.5 rounded bg-[#D91147] text-white text-[10px] font-mono font-bold uppercase tabular-nums">
                  {unreadCount} Belum Dibaca
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-[#2BB673]/15 text-[#34D399] text-[10px] font-mono font-bold uppercase">
                  Semua Terbaca
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={busyBulk}
                  onClick={markAllAsRead}
                  className="px-2.5 py-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.14] text-[11px] font-bold text-[#F7F6F2] inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                >
                  {busyBulk ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCheck className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                  )}
                  <span>Tandai semua</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup panel notifikasi"
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#A8ABB6] hover:text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 3-Tab Filter: Semua / Belum Dibaca / Sudah Dibaca */}
          <div className="px-3 py-2 border-b border-white/10 flex items-center gap-1.5 bg-[#0E1016]">
            {(
              [
                { id: "all", label: `Semua (${notifications.length})` },
                { id: "unread", label: `Belum Dibaca (${unreadCount})` },
                { id: "read", label: `Sudah Dibaca (${readCount})` },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] ${
                    active
                      ? "bg-[#D91147] text-white"
                      : "text-[#A8ABB6] hover:text-white hover:bg-white/[0.05]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {errorNotice && (
            <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/30 text-[11px] text-rose-200">
              {errorNotice}
            </div>
          )}

          {/* Notification Items List */}
          <div className="overflow-y-auto divide-y divide-white/[0.08] flex-1">
            {displayedNotifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#A8ABB6] flex flex-col items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-[#34D399]/70" aria-hidden="true" />
                <span>
                  {filter === "unread"
                    ? "Semua notifikasi sudah dibaca."
                    : filter === "read"
                    ? "Belum ada notifikasi yang ditandai terbaca."
                    : "Belum ada pemberitahuan untuk akun Anda."}
                </span>
              </div>
            ) : (
              displayedNotifications.map((n) => {
                const resolvedUrl = resolveDefaultActionUrl(n.type, n.actionUrl);
                const actionLabel = getNotifActionLabel(n.type, resolvedUrl);
                const isUnread = !n.isRead;
                const isSpecialCard = n.type === "special_card_granted";
                return (
                  <div
                    key={n.id}
                    className={`relative p-4 flex items-start gap-3 transition-colors border-l-[3px] ${
                      isUnread
                        ? isSpecialCard
                          ? "border-l-[#D8A93A] bg-[#1A1812] hover:bg-[#232018]"
                          : "border-l-[#D91147] bg-[#171A24] hover:bg-[#1E2230]"
                        : "border-l-transparent bg-[#0B0C10] hover:bg-[#12141C]"
                    }`}
                  >
                    <div
                      className={`mt-0.5 shrink-0 p-2 rounded-lg border ${
                        isUnread
                          ? isSpecialCard
                            ? "bg-[#0B0C10] border-[#D8A93A]/45"
                            : "bg-[#0B0C10] border-white/15"
                          : "bg-[#14161D]/60 border-white/[0.06]"
                      }`}
                    >
                      {getTypeIcon(n.type, n.isRead)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className="w-full text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] rounded"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`text-xs leading-snug line-clamp-1 ${
                              isUnread
                                ? "font-extrabold text-[#F7F6F2] group-hover:text-white"
                                : "font-medium text-[#8B8F9C] group-hover:text-[#CBD5E1]"
                            }`}
                          >
                            {n.title}
                          </span>
                          {isUnread ? (
                            <span
                              className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                                isSpecialCard
                                  ? "bg-[#D8A93A]/20 border border-[#D8A93A]/50 text-[#FDE68A]"
                                  : "bg-[#D91147]/20 border border-[#D91147]/45 text-[#FF6B8A]"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSpecialCard ? "bg-[#D8A93A]" : "bg-[#D91147]"
                                }`}
                              />
                              BARU
                            </span>
                          ) : (
                            <span className="shrink-0 inline-flex items-center gap-1 text-[#34D399]/75 font-mono text-[9px] font-semibold uppercase">
                              <CheckCheck className="w-3 h-3" aria-hidden="true" />
                              Dibaca
                            </span>
                          )}
                        </div>

                        {n.message && (
                          <p
                            className={`text-xs leading-relaxed line-clamp-2 ${
                              isUnread ? "text-[#D1D5DB]" : "text-[#8B8F9C]"
                            }`}
                          >
                            {n.message}
                          </p>
                        )}
                      </button>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-[#8B8F9C] tabular-nums">
                          {formatNotifTimestamp(n.createdAt)}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === n.id}
                            onClick={() => setReadState(n.id, !n.isRead)}
                            className="text-[11px] font-semibold text-[#A8ABB6] hover:text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] rounded"
                            title={n.isRead ? "Tandai belum dibaca" : "Tandai sudah dibaca"}
                          >
                            {n.isRead ? (
                              <>
                                <Mail className="w-3 h-3" aria-hidden="true" />
                                <span>Belum dibaca</span>
                              </>
                            ) : (
                              <>
                                <MailOpen className="w-3 h-3 text-[#34D399]" aria-hidden="true" />
                                <span>Tandai dibaca</span>
                              </>
                            )}
                          </button>

                          {actionLabel && resolvedUrl && (
                            <button
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              className={`text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] rounded ${
                                isUnread
                                  ? "text-[#D8A93A] hover:text-white"
                                  : "text-[#A8ABB6] hover:text-white"
                              }`}
                            >
                              <span>{actionLabel}</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Link to Full Notification Center */}
          <div className="px-4 py-2.5 border-t border-white/10 bg-[#14161D] flex items-center justify-between">
            <span className="text-[11px] font-mono text-[#A8ABB6]">
              {unreadCount} belum dibaca &bull; {readCount} terbaca
            </span>
            <Link
              href="/me/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs font-bold text-[#D8A93A] hover:text-white inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] rounded"
            >
              <span>Pusat Notifikasi</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
