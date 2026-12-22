"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Edit3,
  ShieldCheck,
  Network,
  Lock,
  Eye,
  EyeOff,
  Share2,
  UserCheck,
} from "lucide-react";
import { StatusBadge } from "@esport-sumbar/ui";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { ProfileEditDrawer } from "./drawers/ProfileEditDrawer";
import { VerificationDrawer } from "./drawers/VerificationDrawer";
import { PrivacySettingsModal } from "./drawers/PrivacySettingsModal";
import { ShareCardModal } from "@/components/card/ShareCardModal";
import { mapVerificationToCard } from "@esport-sumbar/contracts";
import { mapProfileToUnifiedCardData } from "@/lib/cards/mapping";

export interface OwnerControlBarProps {
  profile: UnifiedProfileDetail;
  previewAsPublic: boolean;
  onTogglePreviewPublic: (enabled: boolean) => void;
  onSelectTab?: (tab: string) => void;
  onProfileUpdated?: () => void;
  initialAction?: "edit" | "verify" | "privacy" | "ecosystem" | null;
}

export function OwnerControlBar({
  profile,
  previewAsPublic,
  onTogglePreviewPublic,
  onProfileUpdated,
  initialAction,
}: OwnerControlBarProps) {
  const [editDrawerOpen, setEditDrawerOpen] = useState(initialAction === "edit");
  const [verificationDrawerOpen, setVerificationDrawerOpen] = useState(
    initialAction === "verify"
  );
  const [privacyModalOpen, setPrivacyModalOpen] = useState(
    initialAction === "privacy"
  );
  const [shareModalOpen, setShareModalOpen] = useState(false);

  if (previewAsPublic) {
    return (
      <div className="sticky top-20 z-40 mb-6 flex flex-wrap items-center justify-between gap-3 p-3.5 px-5 rounded-2xl bg-[#0C0C26] border border-[#D91147]/50 shadow-xl">
        <div className="flex items-center gap-2.5 text-xs text-[#C8CEEA]">
          <Eye className="w-4 h-4 text-[#FF4D79] shrink-0" />
          <span>Mode pratinjau publik aktif (tampilan pengunjung umum)</span>
        </div>
        <button
          type="button"
          onClick={() => onTogglePreviewPublic(false)}
          className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Kembali ke Mode Pengurus</span>
        </button>
      </div>
    );
  }

  const cardStatus = mapVerificationToCard(profile.verificationStatus);

  return (
    <>
      <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#242456] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-center text-[#FF4D79] shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white">
                  Panel Pengelolaan Profil &amp; Kartu
                </span>
                <span className="px-2 py-0.5 rounded bg-[#14143A] border border-[#242456] text-xs font-mono font-semibold text-[#C8CEEA]">
                  PEMILIK / PENGURUS
                </span>
              </div>
              <p className="text-xs text-[#8E97B4] mt-0.5">
                Perbarui profil, ajukan verifikasi resmi, atur koneksi 7 entitas, atau kelola privasi data.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <StatusBadge status={cardStatus} size="sm" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEditDrawerOpen(true)}
            className="min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#FF4D79]" />
            <span>Edit Profil</span>
          </button>

          <button
            type="button"
            onClick={() => setVerificationDrawerOpen(true)}
            className="min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Verifikasi &amp; Lencana</span>
          </button>

          <Link
            href={`/me/ecosystem?profile=${profile.id}`}
            className="min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-xs font-bold text-white transition-colors"
          >
            <Network className="w-3.5 h-3.5" />
            <span>Pusat Ekosistem &amp; Roster</span>
          </Link>

          <button
            type="button"
            onClick={() => setPrivacyModalOpen(true)}
            className="min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#8E97B4]" />
            <span>Privasi Data</span>
          </button>

          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#8E97B4]" />
            <span>Bagikan Kartu</span>
          </button>

          <div className="sm:ml-auto">
            <button
              type="button"
              onClick={() => onTogglePreviewPublic(true)}
              className="min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#05051A] hover:bg-[#14143A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#FF4D79]" />
              <span>Pratinjau Publik</span>
            </button>
          </div>
        </div>
      </div>

      <ProfileEditDrawer
        isOpen={editDrawerOpen}
        onClose={() => setEditDrawerOpen(false)}
        profile={profile}
        onSuccess={() => {
          if (onProfileUpdated) onProfileUpdated();
        }}
      />

      <VerificationDrawer
        isOpen={verificationDrawerOpen}
        onClose={() => setVerificationDrawerOpen(false)}
        profile={profile}
        onSuccess={() => {
          if (onProfileUpdated) onProfileUpdated();
        }}
      />

      <PrivacySettingsModal
        isOpen={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
        profile={profile}
        onSuccess={() => {
          if (onProfileUpdated) onProfileUpdated();
        }}
      />

      {shareModalOpen && (
        <ShareCardModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          cardData={{
            type: profile.entityType as any,
            rarity: (profile.rarityTier as any) || "rookie",
            verification: (cardStatus === "prov_verified" ? "verified" : cardStatus) as any,
            data: mapProfileToUnifiedCardData(profile),
          }}
        />
      )}
    </>
  );
}
