"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Edit3,
  ShieldCheck,
  Network,
  Lock,
  Eye,
  EyeOff,
  UserCheck,
  Monitor,
  Trophy,
  Plus,
} from "lucide-react";
import { StatusBadge } from "@esport-sumbar/ui";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { ProfileEditDrawer } from "./drawers/ProfileEditDrawer";
import { VerificationDrawer } from "./drawers/VerificationDrawer";
import { PrivacySettingsModal } from "./drawers/PrivacySettingsModal";
import { AddTeamDivisionModal } from "@/components/team/AddTeamDivisionModal";
import { mapVerificationToCard } from "@esport-sumbar/contracts";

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
  const [addDivisionModalOpen, setAddDivisionModalOpen] = useState(false);

  useEffect(() => {
    setEditDrawerOpen(initialAction === "edit");
    setVerificationDrawerOpen(initialAction === "verify");
    setPrivacyModalOpen(initialAction === "privacy");
  }, [initialAction]);

  if (previewAsPublic) {
    return (
      <div className="sticky top-20 z-40 mb-6 flex flex-wrap items-center justify-between gap-3 py-3 px-4 sm:px-5 rounded-lg bg-[#13151C] border border-[#D91147]/60">
        <div className="flex items-center gap-2.5 text-xs text-[#F7F6F2]">
          <Eye className="w-4 h-4 text-[#FF4D79] shrink-0" aria-hidden="true" />
          <span>Mode pratinjau publik aktif (tampilan pengunjung umum)</span>
        </div>
        <button
          type="button"
          onClick={() => onTogglePreviewPublic(false)}
          className="btn-v5-primary min-h-[40px] py-1.5 px-4 text-xs"
        >
          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Mode Pengurus</span>
        </button>
      </div>
    );
  }

  const cardStatus = mapVerificationToCard(profile.verificationStatus);

  return (
    <>
      <div className="mb-6 bg-[#13151C] border-y sm:border border-white/12 sm:rounded-lg px-4 sm:px-6 py-4 flex flex-col gap-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <UserCheck className="w-5 h-5 text-[#D8A93A] shrink-0" aria-hidden="true" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-heading text-base font-black uppercase tracking-wide text-[#F7F6F2]">
                  Panel Pengelolaan Profil &amp; Kartu
                </span>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#D8A93A]">
                  PEMILIK / PENGURUS
                </span>
              </div>
              <p className="text-xs text-[#A8ABB6] mt-0.5">
                Perbarui profil, ajukan verifikasi resmi, atur koneksi 8 entitas, atau kelola
                privasi data.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <StatusBadge status={cardStatus} size="sm" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/me/edit?profile=${profile.id}`}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#FF4D79]" aria-hidden="true" />
            <span>Edit Profil</span>
          </Link>

          {profile.entityType === "team" && (
            <button
              type="button"
              onClick={() => setAddDivisionModalOpen(true)}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/45 text-xs font-semibold text-[#D8A93A] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tambah Divisi</span>
            </button>
          )}

          {profile.entityType === "venue" && (
            <Link
              href={`/me/venue?venue=${profile.id}`}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/40 text-xs font-semibold text-[#D8A93A] transition-colors"
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kelola Booking Venue</span>
            </Link>
          )}

          {profile.entityType === "organizer" && (
            <Link
              href="/me/organizer"
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/40 text-xs font-semibold text-[#D8A93A] transition-colors"
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Workspace EO</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setVerificationDrawerOpen(true)}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
            <span>Verifikasi &amp; Lencana</span>
          </button>

          <Link
            href={`/me/ecosystem?profile=${profile.id}`}
            className="btn-v5-primary min-h-[42px] px-4 py-2 text-xs"
          >
            <Network className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pusat Ekosistem &amp; Roster</span>
          </Link>

          <button
            type="button"
            onClick={() => setPrivacyModalOpen(true)}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#A8ABB6]" aria-hidden="true" />
            <span>Privasi Data</span>
          </button>

          <div className="sm:ml-auto">
            <button
              type="button"
              onClick={() => onTogglePreviewPublic(true)}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-transparent hover:bg-white/10 border border-white/20 text-xs font-semibold text-[#F7F6F2] transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#FF4D79]" aria-hidden="true" />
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

      {profile.entityType === "team" && (
        <AddTeamDivisionModal
          isOpen={addDivisionModalOpen}
          onClose={() => setAddDivisionModalOpen(false)}
          sourceTeamProfileId={profile.id}
          teamDisplayName={profile.displayName}
          existingDivisions={
            profile.siblingDivisions?.map((d) => ({
              id: d.id,
              mainGameId: d.mainGameId,
              mainGameName: d.mainGameName,
              mainGameShort: d.mainGameShort,
              slug: d.slug,
            })) || [
              {
                id: profile.id,
                mainGameId: profile.mainGameId || null,
                mainGameName: profile.mainGameName,
                mainGameShort: profile.mainGameShort,
                slug: profile.slug,
              },
            ]
          }
          onCreated={() => {
            if (onProfileUpdated) onProfileUpdated();
          }}
        />
      )}
    </>
  );
}
