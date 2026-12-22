"use client";

import React from "react";
import { ShieldCheck, PauseCircle, Clock } from "lucide-react";
import { CardVerification, CardSize } from "@/types/card";

interface VerificationBadgeProps {
  status: CardVerification | "verified" | "under_review" | "suspended" | "unverified";
  regionCode?: string;
  badgeNumber?: string;
  size?: CardSize;
}

export function VerificationBadge({
  status,
  badgeNumber,
  size = "md",
}: VerificationBadgeProps) {
  if (!status || status === "unverified") {
    return null;
  }

  const isSmall = size === "sm";

  if (status === "verified") {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D1A12] border border-[#D4AF37]/80"
        title={
          badgeNumber
            ? `Terverifikasi ESPORT SUMBAR (${badgeNumber})`
            : "Terverifikasi resmi oleh ESPORT SUMBAR"
        }
      >
        <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
        <span className="font-heading uppercase tracking-wider font-bold text-[#D4AF37] text-xs leading-none">
          {isSmall ? "Verified" : "Terverifikasi"}
        </span>
      </div>
    );
  }

  if (status === "reverify" || status === "under_review") {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D1A12] border border-[#F59E0B]/60"
        title="Dalam Proses Telaah Verifikasi ESPORT SUMBAR"
      >
        <Clock className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
        <span className="font-heading uppercase tracking-wider font-bold text-[#F59E0B] text-xs leading-none">
          Telaah
        </span>
      </div>
    );
  }

  if (status === "suspended") {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#14143A] border border-[#F04438]/50"
        title="Status Profil Ditangguhkan"
      >
        <PauseCircle className="w-3.5 h-3.5 text-[#F87171] shrink-0" />
        <span className="font-heading uppercase tracking-wider font-semibold text-[#F87171] text-xs leading-none">
          Ditangguhkan
        </span>
      </div>
    );
  }

  return null;
}
