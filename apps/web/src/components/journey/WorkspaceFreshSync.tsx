"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

interface WorkspaceFreshSyncProps {
  /** Profil yang sedang dipantau status persetujuannya */
  profileId?: string;
  /** Status persetujuan yang di-render oleh server (mis. "pending_approval" | "approved" | "rejected") */
  expectedApprovalStatus?: string;
  /** Tampilkan tombol interaktif "Periksa Status Terbaru" (cocok saat status masih menunggu Admin) */
  showManualButton?: boolean;
  buttonLabel?: string;
  /** Selalu panggil router.refresh() sekali saat kembali ke tab (mis. untuk status rating turnamen) */
  refreshOnFocus?: boolean;
}

/**
 * Sinkronisasi status live pada halaman workspace (/me/*) agar navigasi
 * Next.js Client Router Cache tidak pernah menampilkan status "Menunggu Persetujuan"
 * yang sudah usang setelah Admin menyetujui profil EO, Venue, atau Turnamen.
 */
export function WorkspaceFreshSync({
  profileId,
  expectedApprovalStatus,
  showManualButton = false,
  buttonLabel = "Periksa Status Terbaru",
  refreshOnFocus = false,
}: WorkspaceFreshSyncProps) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);

  const syncLiveStatus = useCallback(
    async (forceRefresh = false) => {
      if (typeof window === "undefined") return;
      setChecking(true);
      try {
        if (profileId && expectedApprovalStatus) {
          const res = await fetch("/api/me/profiles", { cache: "no-store" });
          if (res.ok) {
            const json = await res.json();
            const list = Array.isArray(json?.profiles) ? json.profiles : [];
            const matched = list.find((p: any) => p.id === profileId);
            if (matched && matched.approvalStatus && matched.approvalStatus !== expectedApprovalStatus) {
              router.refresh();
              return;
            }
          }
        }
        if (forceRefresh) {
          router.refresh();
        }
      } catch {
        if (forceRefresh) {
          router.refresh();
        }
      } finally {
        setChecking(false);
      }
    },
    [profileId, expectedApprovalStatus, router]
  );

  useEffect(() => {
    // Segera verifikasi saat komponen mount jika status server masih pending_approval / rejected
    if (profileId && expectedApprovalStatus && expectedApprovalStatus !== "approved") {
      syncLiveStatus(false);
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      if (refreshOnFocus) {
        router.refresh();
      } else if (profileId && expectedApprovalStatus && expectedApprovalStatus !== "approved") {
        syncLiveStatus(false);
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [profileId, expectedApprovalStatus, refreshOnFocus, router, syncLiveStatus]);

  if (!showManualButton) return null;

  return (
    <button
      type="button"
      disabled={checking}
      onClick={() => syncLiveStatus(true)}
      className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
      <span>{checking ? "Memeriksa..." : buttonLabel}</span>
    </button>
  );
}
