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
  Clock,
  AlertTriangle,
  CreditCard,
} from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { ProfileEditDrawer } from "./drawers/ProfileEditDrawer";
import { VerificationDrawer } from "./drawers/VerificationDrawer";
import { PrivacySettingsModal } from "./drawers/PrivacySettingsModal";
import { AddTeamDivisionModal } from "@/components/team/AddTeamDivisionModal";

export interface OwnerControlBarProps {
  profile: UnifiedProfileDetail;
  previewAsPublic: boolean;
  onTogglePreviewPublic: (enabled: boolean) => void;
  onSelectTab?: (tab: string) => void;
  onProfileUpdated?: () => void;
  initialAction?: "edit" | "verify" | "privacy" | "ecosystem" | null;
}

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "EO",
};

const ENTITY_BADGE_CLASSES: Record<string, string> = {
  player: "bg-[#D91147]/20 text-[#FF8CA8] border-[#D91147]/45",
  coach: "bg-sky-500/20 text-sky-300 border-sky-400/40",
  team: "bg-violet-500/20 text-violet-300 border-violet-400/40",
  organizer: "bg-[#D8A93A]/20 text-[#F3D27A] border-[#D8A93A]/45",
  community: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  venue: "bg-cyan-500/20 text-cyan-300 border-cyan-400/40",
  campus: "bg-indigo-500/20 text-indigo-300 border-indigo-400/40",
  school: "bg-teal-500/20 text-teal-300 border-teal-400/40",
};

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
      <div className="sticky top-16 sm:top-20 z-40 mb-3 sm:mb-5 flex flex-wrap items-center justify-between gap-2.5 py-2.5 px-3 sm:px-4 rounded-lg bg-[#13151C] border border-[#D91147]/60">
        <div className="flex items-center gap-2 text-xs text-[#F7F6F2]">
          <Eye className="w-4 h-4 text-[#FF4D79] shrink-0" aria-hidden="true" />
          <span>Mode pratinjau publik aktif</span>
        </div>
        <button
          type="button"
          onClick={() => onTogglePreviewPublic(false)}
          className="btn-v5-primary !min-h-[40px] !py-1.5 !px-3.5 text-xs shrink-0 whitespace-nowrap"
        >
          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Mode Pengurus</span>
        </button>
      </div>
    );
  }

  const isVerified = profile.verificationStatus === "verified";
  const isPending =
    profile.verificationStatus === "submitted" ||
    profile.verificationStatus === "under_review";
  const isRevision = profile.verificationStatus === "revision_requested";
  const isSuspended = profile.verificationStatus === "suspended";

  const gamePill =
    profile.entityType === "venue"
      ? null
      : profile.mainGameShort ||
        profile.divisionLabel ||
        profile.mainGameName ||
        null;

  const entityLabel = ENTITY_LABELS[profile.entityType] || profile.entityType;
  const entityTone =
    ENTITY_BADGE_CLASSES[profile.entityType] ||
    "bg-white/10 text-[#F7F6F2] border-white/20";

  const statusPill = isVerified
    ? {
        label: "Terverifikasi Emas",
        className: "bg-[#D8A93A]/20 border-[#D8A93A]/55 text-[#F3D27A]",
        dot: "bg-[#D8A93A]",
      }
    : isPending
    ? {
        label: "Menunggu Verifikasi",
        className: "bg-[#E59A2D]/18 border-[#E59A2D]/50 text-[#FBBF24]",
        dot: "bg-[#E59A2D]",
      }
    : isRevision
    ? {
        label: "Perlu Revisi",
        className: "bg-[#D92D20]/18 border-[#D92D20]/50 text-[#FCA5A5]",
        dot: "bg-[#FF6B63]",
      }
    : isSuspended
    ? {
        label: "Ditangguhkan",
        className: "bg-[#D92D20]/20 border-[#D92D20]/55 text-[#FCA5A5]",
        dot: "bg-[#D92D20]",
      }
    : {
        label: "Belum Verifikasi",
        className: "bg-white/[0.06] border-white/18 text-[#A8ABB6]",
        dot: "bg-[#6B7280]",
      };

  return (
    <>
      <div className="mb-3 sm:mb-5 bg-[#13151C] border border-white/12 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserCheck className="w-4 h-4 text-[#D8A93A] shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex flex-col lg:flex-row lg:items-center lg:gap-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-heading text-sm sm:text-base font-black uppercase tracking-wide text-[#F7F6F2] leading-tight">
                  Panel Pengelolaan Profil &amp; Kartu
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#D8A93A]">
                  PEMILIK / PENGURUS
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1 lg:mt-0 text-xs">
                <span
                  className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold uppercase ${entityTone}`}
                >
                  {entityLabel}
                </span>
                <span className="text-white/30" aria-hidden="true">
                  ·
                </span>
                <span className="font-bold text-[#F7F6F2] truncate max-w-[180px] sm:max-w-[220px]">
                  {profile.displayName}
                </span>
                {gamePill && (
                  <>
                    <span className="text-white/30" aria-hidden="true">
                      ·
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/18 font-mono text-[10px] font-bold uppercase text-[#F7F6F2]">
                      {gamePill}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border font-mono text-[10px] font-bold uppercase ${statusPill.className}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusPill.dot}`}
                aria-hidden="true"
              />
              <span>{statusPill.label}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 -mx-1 px-1 sm:mx-0 sm:px-0 sm:flex-wrap">
          <Link
            href={`/me/edit?profile=${profile.id}`}
            className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" aria-hidden="true" />
            <span>Edit Profil</span>
          </Link>

          <Link
            href={`/me/card?profile=${profile.id}`}
            className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" aria-hidden="true" />
            <span>Kartu Saya</span>
          </Link>

          {profile.entityType === "team" && (
            <button
              type="button"
              onClick={() => setAddDivisionModalOpen(true)}
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/45 text-xs font-semibold text-[#D8A93A] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Tambah Divisi</span>
            </button>
          )}

          {profile.entityType === "venue" && (
            <Link
              href={`/me/venue?venue=${profile.id}`}
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/40 text-xs font-semibold text-[#D8A93A] transition-colors"
            >
              <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Kelola Booking Venue</span>
            </Link>
          )}

          {profile.entityType === "organizer" && (
            <Link
              href={`/me/organizer?org=${profile.id}`}
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/40 text-xs font-semibold text-[#D8A93A] transition-colors"
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Workspace EO</span>
            </Link>
          )}

          {isVerified ? (
            <Link
              href={`/me/verification?profile=${profile.id}`}
              aria-label="Verifikasi & Lencana: Terverifikasi Emas"
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D8A93A]/18 hover:bg-[#D8A93A]/28 border border-[#D8A93A]/55 text-xs font-bold text-[#F3D27A] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" aria-hidden="true" />
              <span>Terverifikasi Emas</span>
            </Link>
          ) : isPending ? (
            <button
              type="button"
              onClick={() => setVerificationDrawerOpen(true)}
              aria-label="Verifikasi & Lencana: Menunggu Verifikasi"
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E59A2D]/15 hover:bg-[#E59A2D]/25 border border-[#E59A2D]/45 text-xs font-semibold text-[#FBBF24] transition-colors cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
              <span>Menunggu Verifikasi</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVerificationDrawerOpen(true)}
              aria-label="Verifikasi & Lencana"
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors cursor-pointer"
            >
              {isRevision ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[#FF6B63] shrink-0" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" aria-hidden="true" />
              )}
              <span>{isRevision ? "Perbaiki Verifikasi" : "Ajukan Verifikasi"}</span>
            </button>
          )}

          <Link
            href={`/me/ecosystem?profile=${profile.id}`}
            className="btn-v5-primary shrink-0 whitespace-nowrap !min-h-[44px] sm:!min-h-[40px] !px-3.5 !py-1.5 text-xs"
          >
            <Network className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pusat Ekosistem &amp; Roster</span>
          </Link>

          <Link
            href={`/me/privacy?profile=${profile.id}`}
            className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/12 text-xs font-semibold text-[#F7F6F2] transition-colors"
          >
            <Lock className="w-3.5 h-3.5 text-[#A8ABB6] shrink-0" aria-hidden="true" />
            <span>Privasi Data</span>
          </Link>

          <div className="shrink-0 sm:ml-auto">
            <button
              type="button"
              onClick={() => onTogglePreviewPublic(true)}
              className="shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent hover:bg-white/10 border border-white/20 text-xs font-semibold text-[#F7F6F2] transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" aria-hidden="true" />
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
