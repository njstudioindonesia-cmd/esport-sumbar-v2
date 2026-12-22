"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Network,
  X,
} from "lucide-react";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "verification" | "relation" | "system" | "security";
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

export function NotificationPanel() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const panelRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/me/notifications?limit=20");
      if (res.ok) {
        const data = await res.json();
        if (data.notifications && Array.isArray(data.notifications)) {
          const items: NotificationItem[] = data.notifications.map((n: any) => ({
            id: n.id,
            title: n.title || "Pemberitahuan",
            message: n.body || n.content || n.message || "",
            type: n.type || "system",
            isRead: n.is_read ?? n.isRead ?? false,
            createdAt: n.created_at || n.createdAt || "",
            actionUrl: n.action_url || n.actionUrl || undefined,
          }));
          setNotifications(items);
          setUnreadCount(items.filter((i) => !i.isRead).length);
        }
      }
    } catch {
      // Quiet fallback when offline
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const markAsRead = async (id: string) => {
    try {
      await fetch("/api/me/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch {
      // Optimistic state update below
    } finally {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }
    setIsOpen(false);
    if (item.actionUrl && item.actionUrl.startsWith("/")) {
      router.push(item.actionUrl);
    }
  };

  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    for (const item of unread) {
      await markAsRead(item.id);
    }
  };

  const displayedNotifications =
    filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "verification":
        return <ShieldCheck className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />;
      case "relation":
        return <Network className="w-4 h-4 text-[#2BB673]" aria-hidden="true" />;
      case "security":
        return <AlertTriangle className="w-4 h-4 text-[#FF6B63]" aria-hidden="true" />;
      default:
        return <Clock className="w-4 h-4 text-[#8E97B4]" aria-hidden="true" />;
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Pemberitahuan Akun"
        aria-expanded={isOpen}
        className="relative w-11 h-11 rounded-lg bg-[#0C0C26] hover:bg-[#14143A] border border-white/[0.12] hover:border-[#6A7396] text-[#B8C0D8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D91147] text-white text-xs font-bold flex items-center justify-center border-2 border-[#05051A] tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Daftar Notifikasi"
          className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto top-[64px] sm:top-auto sm:mt-2 w-auto sm:w-96 rounded-2xl bg-[#0C0C26] border border-white/[0.12] shadow-panel z-50 overflow-hidden flex flex-col max-h-[75vh] sm:max-h-[480px]"
        >
          <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-lg bg-[#D91147]/20 text-[#FF4D79] text-xs font-bold tabular-nums">
                  {unreadCount} baru
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-xs text-[#B8C0D8] hover:text-white transition-colors cursor-pointer"
                >
                  Tandai dibaca
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup panel notifikasi"
                className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#8E97B4] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="px-4 py-2 border-b border-white/[0.08] flex items-center gap-2 bg-[#14143A]/40">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "all"
                  ? "bg-[#1D1D4A] text-white"
                  : "text-[#8E97B4] hover:text-white"
              }`}
            >
              Semua ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "unread"
                  ? "bg-[#1D1D4A] text-white"
                  : "text-[#8E97B4] hover:text-white"
              }`}
            >
              Belum Dibaca ({unreadCount})
            </button>
          </div>

          <div className="overflow-y-auto divide-y divide-white/[0.08]">
            {displayedNotifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#8E97B4] flex flex-col items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-[#6A7396]" aria-hidden="true" />
                <span>Tidak ada pemberitahuan {filter === "unread" ? "yang belum dibaca" : "saat ini"}.</span>
              </div>
            ) : (
              displayedNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full text-left p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                    n.isRead
                      ? "hover:bg-white/[0.03]"
                      : "bg-[#D91147]/[0.06] hover:bg-[#D91147]/[0.10]"
                  }`}
                >
                  <div className="mt-0.5 shrink-0 p-2 rounded-lg bg-[#14143A] border border-white/[0.08]">
                    {getTypeIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-bold text-white truncate">
                        {n.title}
                      </span>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#D91147] shrink-0" />
                      )}
                    </div>
                    {n.message && (
                      <p className="text-xs text-[#B8C0D8] leading-relaxed line-clamp-2">
                        {n.message}
                      </p>
                    )}
                    <span className="text-xs text-[#8E97B4] tabular-nums mt-1 block">
                      {n.createdAt ? new Date(n.createdAt).toLocaleDateString("id-ID") : ""}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
