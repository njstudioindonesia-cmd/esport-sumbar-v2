"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CheckCheck,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Network,
  Trophy,
  Mail,
  MailOpen,
  ArrowUpRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { InAppNotificationRecord } from "@/lib/services/notifications";

interface NotificationsCenterClientProps {
  initialNotifications: InAppNotificationRecord[];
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

function getActionCta(type: string, actionUrl?: string): string {
  if (!actionUrl) return "";
  if (actionUrl.startsWith("/me/organizer/tournaments/")) return "Kelola Turnamen";
  if (actionUrl.startsWith("/me/organizer")) return "Buka Workspace EO";
  if (actionUrl.startsWith("/me/venue")) return "Atur Zona PC & Venue";
  if (actionUrl.startsWith("/me/verification")) return "Lihat Verifikasi";
  if (actionUrl.startsWith("/me/ecosystem")) return "Buka Ekosistem";
  if (type === "organization_rejected") return "Perbaiki Profil";
  return "Buka Halaman";
}

export function NotificationsCenterClient({
  initialNotifications,
}: NotificationsCenterClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<InAppNotificationRecord[]>(initialNotifications);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyBulk, setBusyBulk] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const unreadCount = items.filter((i) => !i.isRead).length;
  const readCount = items.length - unreadCount;

  const filtered =
    filter === "unread"
      ? items.filter((i) => !i.isRead)
      : filter === "read"
      ? items.filter((i) => i.isRead)
      : items;

  const refreshFromServer = async () => {
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/me/notifications?limit=60", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.notifications)) {
          setItems(json.notifications);
        }
      }
    } finally {
      setRefreshing(false);
    }
  };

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
    if (item.actionUrl && item.actionUrl.startsWith("/")) {
      router.push(item.actionUrl);
      router.refresh();
    }
  };

  const renderIcon = (type: string) => {
    switch (type) {
      case "organization_approved":
        return <CheckCircle2 className="w-5 h-5 text-[#116B42]" aria-hidden="true" />;
      case "organization_rejected":
      case "tournament_rejected":
        return <AlertTriangle className="w-5 h-5 text-[#B42318]" aria-hidden="true" />;
      case "tournament_approved":
        return <Trophy className="w-5 h-5 text-[#8A6208]" aria-hidden="true" />;
      case "verification":
      case "verification_approved":
      case "verification_revision":
        return <ShieldCheck className="w-5 h-5 text-[#8A6208]" aria-hidden="true" />;
      case "relation":
      case "relation_requested":
      case "relation_approved":
        return <Network className="w-5 h-5 text-[#116B42]" aria-hidden="true" />;
      default:
        return <Clock className="w-5 h-5 text-[#4E5260]" aria-hidden="true" />;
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
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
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
            onClick={refreshFromServer}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#111216]/20 bg-[#FAF9F5] hover:bg-white text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Segarkan</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={busyBulk}
              onClick={handleMarkAllRead}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
            Setiap keputusan persetujuan Admin untuk EO, Venue, pengesahan rating turnamen, dan
            undangan relasi ekosistem akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => {
            const isUnread = !item.isRead;
            const ctaLabel = getActionCta(String(item.type), item.actionUrl);

            return (
              <article
                key={item.id}
                className={`p-5 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isUnread
                    ? "bg-white border-[#D91147]/45 border-l-4 border-l-[#D91147] shadow-sm"
                    : "bg-[#EAE6DC]/75 border-[#111216]/12"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`mt-0.5 p-2.5 rounded-lg shrink-0 ${
                      isUnread ? "bg-[#F3F0E8]" : "bg-[#E2DDD1] opacity-75"
                    }`}
                  >
                    {renderIcon(String(item.type))}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {isUnread ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D91147] text-white font-mono text-[10px] font-bold uppercase">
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
                          isUnread ? "text-[#2D303A]" : "text-[#5E6370]"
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
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#111216]/20 bg-[#FAF9F5] hover:bg-white text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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

                  {ctaLabel && item.actionUrl && (
                    <button
                      type="button"
                      onClick={() => handleOpenAction(item)}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isUnread
                          ? "bg-[#D91147] hover:bg-[#B80D3B] text-white"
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
