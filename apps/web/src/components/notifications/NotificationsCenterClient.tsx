"use client";

import React, { useState, useEffect, useCallback, useId } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CheckCheck,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Trophy,
  Mail,
  MailOpen,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  Sparkles,
  Users,
  Heart,
  UserPlus,
  Calendar,
  Award,
} from "lucide-react";
import type { InAppNotificationRecord } from "@/lib/services/notifications";
import { createClient } from "@/lib/supabase/client";

interface NotificationsCenterClientProps {
  initialNotifications: InAppNotificationRecord[];
  accountId?: string;
}

function formatDateTime(iso: string): string {
  if (!iso) return "";
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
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

function getActionCta(type: string, actionUrl?: string): string {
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
  if (type === "profile_liked" || type === "player_connected" || type.startsWith("achievement_")) {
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
  return "Buka Halaman";
}

function renderTypeIcon(type: string) {
  if (type === "special_card_granted" || type === "special_card_revoked") {
    return <Sparkles className="w-5 h-5 text-[#8A6208]" aria-hidden="true" />;
  }
  if (type === "profile_liked") {
    return <Heart className="w-5 h-5 text-[#D91147]" aria-hidden="true" />;
  }
  if (type === "player_connected") {
    return <UserPlus className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />;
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
        ? "text-[#B42318]"
        : "text-[#116B42]";
    return <Users className={`w-5 h-5 ${tone}`} aria-hidden="true" />;
  }
  if (
    type === "tournament_registered" ||
    type === "tournament_registration_updated" ||
    type === "tournament_approved" ||
    type === "tournament_rejected" ||
    type === "tournament_result" ||
    type === "rating_updated"
  ) {
    const tone = type === "tournament_rejected" ? "text-[#B42318]" : "text-[#8A6208]";
    return <Trophy className={`w-5 h-5 ${tone}`} aria-hidden="true" />;
  }
  if (type === "booking_created" || type === "booking_submitted" || type === "booking_updated") {
    return <Calendar className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />;
  }
  if (type.startsWith("achievement_")) {
    const tone = type === "achievement_rejected" ? "text-[#B42318]" : "text-[#8A6208]";
    return <Award className={`w-5 h-5 ${tone}`} aria-hidden="true" />;
  }
  if (type.startsWith("verification_") || type === "verification" || type.startsWith("organization_")) {
    const tone =
      type === "organization_rejected" ||
      type === "verification_rejected" ||
      type === "verification_suspended"
        ? "text-[#B42318]"
        : type === "organization_approved" || type === "verification_approved"
        ? "text-[#116B42]"
        : "text-[#8A6208]";
    return <ShieldCheck className={`w-5 h-5 ${tone}`} aria-hidden="true" />;
  }
  if (type === "security" || type === "security_alert") {
    return <AlertTriangle className="w-5 h-5 text-[#B42318]" aria-hidden="true" />;
  }
  if (type === "report_resolved") {
    return <CheckCircle2 className="w-5 h-5 text-[#116B42]" aria-hidden="true" />;
  }
  return <Clock className="w-5 h-5 text-[#4E5260]" aria-hidden="true" />;
}

export function NotificationsCenterClient({
  initialNotifications,
  accountId,
}: NotificationsCenterClientProps) {
  const router = useRouter();
  const instanceId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [items, setItems] = useState<InAppNotificationRecord[]>(initialNotifications);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyBulk, setBusyBulk] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [userId, setUserId] = useState<string | null>(
    accountId || initialNotifications[0]?.accountId || null
  );

  const unreadCount = items.filter((i) => !i.isRead).length;
  const readCount = items.length - unreadCount;

  const filtered =
    filter === "unread"
      ? items.filter((i) => !i.isRead)
      : filter === "read"
      ? items.filter((i) => i.isRead)
      : items;

  const refreshFromServer = useCallback(async (silent = false) => {
    if (!silent) {
      setRefreshing(true);
      setFeedback(null);
    }
    try {
      const res = await fetch("/api/me/notifications?limit=60", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.notifications)) {
          setItems(json.notifications);
        }
      }
    } catch {
      // Quiet fallback when offline
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  }, []);

  // Resolve authenticated account ID for Realtime subscription
  useEffect(() => {
    if (userId) return;
    const supabase = createClient();
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted && data?.session?.user?.id) {
        setUserId(data.session.user.id);
      }
    });
    return () => {
      mounted = false;
    };
  }, [userId]);

  // Live Supabase Realtime listener + 25s fallback sync
  useEffect(() => {
    const interval = setInterval(() => {
      refreshFromServer(true);
    }, 25000);

    const onFocus = () => {
      if (document.visibilityState !== "hidden") {
        refreshFromServer(true);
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
        .channel(`notif-center-${userId}-${instanceId}`)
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
              const incoming: InAppNotificationRecord = {
                id: String(row.id),
                accountId: String(row.account_id || userId),
                type: String(row.type || "system"),
                title: p.title || "Pemberitahuan",
                body: p.body || "",
                actionUrl: resolveDefaultActionUrl(String(row.type || ""), p.actionUrl),
                isRead: Boolean(p.is_read ?? false),
                readAt: typeof p.read_at === "string" ? p.read_at : null,
                metadata: p.metadata && typeof p.metadata === "object" ? p.metadata : undefined,
                createdAt: String(row.created_at || new Date().toISOString()),
              };
              setItems((prev) => {
                if (prev.some((n) => n.id === incoming.id)) return prev;
                return [incoming, ...prev].slice(0, 60);
              });
            } else if (eventType === "UPDATE" && row?.id && p?.channel === "in_app") {
              setItems((prev) =>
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
              setItems((prev) => prev.filter((n) => n.id !== String(payload.old.id)));
            }

            refreshFromServer(true);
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
  }, [userId, instanceId, refreshFromServer]);

  const toggleRead = async (id: string, nextIsRead: boolean) => {
    setBusyId(id);
    setFeedback(null);
    const prev = items;
    setItems((cur) => cur.map((n) => (n.id === id ? { ...n, isRead: nextIsRead } : n)));
    try {
      const res = await fetch("/api/me/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isRead: nextIsRead }),
      });
      if (!res.ok) {
        setItems(prev);
        setFeedback({ type: "err", text: "Gagal memperbarui status baca notifikasi." });
      }
    } catch {
      setItems(prev);
      setFeedback({ type: "err", text: "Gangguan jaringan saat memperbarui notifikasi." });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || busyBulk) return;
    setBusyBulk(true);
    setFeedback(null);
    const prev = items;
    setItems((cur) => cur.map((n) => ({ ...n, isRead: true })));
    try {
      const res = await fetch("/api/me/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (!res.ok) {
        setItems(prev);
        setFeedback({ type: "err", text: "Gagal menandai seluruh notifikasi sebagai dibaca." });
      } else {
        setFeedback({ type: "ok", text: "Seluruh notifikasi telah ditandai sudah dibaca." });
      }
    } catch {
      setItems(prev);
      setFeedback({ type: "err", text: "Gangguan jaringan saat memproses permintaan." });
    } finally {
      setBusyBulk(false);
    }
  };

  const handleOpenAction = async (item: InAppNotificationRecord) => {
    if (!item.isRead) {
      await toggleRead(item.id, true);
    }
    const targetUrl = resolveDefaultActionUrl(String(item.type), item.actionUrl);
    if (targetUrl && targetUrl.startsWith("/")) {
      router.push(targetUrl);
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar: Tabs & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#111216]/16">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `Semua (${items.length})` },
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
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91147] ${
                  active
                    ? "bg-[#111216] text-[#FAF9F5]"
                    : "bg-[#FAF9F5] border border-[#111216]/18 text-[#4E5260] hover:text-[#111216]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => refreshFromServer(false)}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#111216]/20 bg-[#FAF9F5] hover:bg-white text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91147]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Segarkan</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={busyBulk}
              onClick={handleMarkAllRead}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111216]"
            >
              {busyBulk ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Tandai Semua Dibaca ({unreadCount})</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 border-l-4 text-xs font-semibold ${
            feedback.type === "ok"
              ? "border-[#116B42] bg-[#FAF9F5] text-[#116B42]"
              : "border-[#D92D20] bg-[#FAF9F5] text-[#B42318]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-16 border-b border-[#111216]/14 text-center flex flex-col items-center gap-2">
          <CheckCircle2 className="w-8 h-8 text-[#116B42]" aria-hidden="true" />
          <p className="font-heading text-xl font-black uppercase text-[#111216]">
            {filter === "unread"
              ? "Tidak Ada Notifikasi Belum Dibaca"
              : filter === "read"
              ? "Belum Ada Notifikasi Terbaca"
              : "Kotak Masuk Masih Kosong"}
          </p>
          <p className="text-xs text-[#4E5260] max-w-md">
            Setiap anugerah kartu khusus hologram, keputusan verifikasi, persetujuan EO dan Venue,
            undangan relasi ekosistem, booking arena, hingga pembaruan turnamen akan muncul secara
            langsung di sini.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => {
            const isUnread = !item.isRead;
            const resolvedUrl = resolveDefaultActionUrl(String(item.type), item.actionUrl);
            const ctaLabel = getActionCta(String(item.type), resolvedUrl);
            const isSpecialCard = String(item.type) === "special_card_granted";

            return (
              <article
                key={item.id}
                className={`p-5 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isUnread
                    ? isSpecialCard
                      ? "bg-white border-[#8A6208]/45 border-l-4 border-l-[#D8A93A] shadow-sm"
                      : "bg-white border-[#D91147]/45 border-l-4 border-l-[#D91147] shadow-sm"
                    : "bg-[#EAE6DC]/75 border-[#111216]/12"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`mt-0.5 p-2.5 rounded-lg shrink-0 ${
                      isUnread
                        ? isSpecialCard
                          ? "bg-[#D8A93A]/20"
                          : "bg-[#F3F0E8]"
                        : "bg-[#E2DDD1] opacity-75"
                    }`}
                  >
                    {renderTypeIcon(String(item.type))}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {isUnread ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                            isSpecialCard
                              ? "bg-[#8A6208] text-white"
                              : "bg-[#D91147] text-white"
                          }`}
                        >
                          BELUM DIBACA
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#116B42]/15 text-[#116B42] font-mono text-[10px] font-bold uppercase">
                          <CheckCheck className="w-3 h-3" aria-hidden="true" />
                          SUDAH DIBACA
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-[#4E5260] tabular-nums">
                        {formatDateTime(item.createdAt)} WIB
                      </span>
                    </div>

                    <h2
                      className={`text-base leading-snug ${
                        isUnread
                          ? "font-extrabold text-[#111216]"
                          : "font-semibold text-[#4E5260]"
                      }`}
                    >
                      {item.title}
                    </h2>
                    {item.body && (
                      <p
                        className={`text-xs sm:text-sm mt-1 leading-relaxed ${
                          isUnread ? "text-[#2D303A]" : "text-[#4E5260]"
                        }`}
                      >
                        {item.body}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => toggleRead(item.id, !item.isRead)}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#111216]/20 bg-[#FAF9F5] hover:bg-white text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91147]"
                  >
                    {item.isRead ? (
                      <>
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tandai Belum Dibaca</span>
                      </>
                    ) : (
                      <>
                        <MailOpen className="w-3.5 h-3.5 text-[#116B42]" aria-hidden="true" />
                        <span>Tandai Dibaca</span>
                      </>
                    )}
                  </button>

                  {ctaLabel && resolvedUrl && (
                    <button
                      type="button"
                      onClick={() => handleOpenAction(item)}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111216] ${
                        isUnread
                          ? isSpecialCard
                            ? "bg-[#8A6208] hover:bg-[#704E06] text-white"
                            : "bg-[#D91147] hover:bg-[#B80D3B] text-white"
                          : "bg-[#111216] hover:bg-[#2A2D38] text-[#FAF9F5]"
                      }`}
                    >
                      <span>{ctaLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
