"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  User,
  ShieldCheck,
  Network,
  Lock,
  ShieldAlert,
  LogOut,
  ExternalLink,
  ChevronDown,
  Edit3,
  Plus,
  Building2,
  Trophy,
  Monitor,
  CalendarCheck,
  Layers,
} from "lucide-react";
import { signOutAction } from "@/app/actions/auth";

export interface UserProfileItem {
  id: string;
  entityType: string;
  esportId: string;
  slug: string;
  displayName: string;
  ign: string | null;
  regionName: string;
  mainGameId?: string | null;
  mainGameName: string;
  mainGameShort?: string | null;
  teamGroupId?: string | null;
  divisionLabel?: string | null;
  avatarUrl: string | null;
  verificationStatus: string;
  approvalStatus?: "approved" | "pending_approval" | "rejected";
  rarityTier?: string;
  managerRole?: "owner" | "manager";
  isPersonal?: boolean;
}

const ENTITY_LABEL: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "EO",
};

function getVerificationMicroStatus(status?: string | null): {
  dot: string;
  label: string;
  textClass: string;
} {
  if (status === "verified") {
    return { dot: "bg-[#D8A93A]", label: "Terverifikasi", textClass: "text-[#D8A93A]" };
  }
  if (status === "submitted" || status === "under_review") {
    return { dot: "bg-[#E59A2D]", label: "Ditinjau", textClass: "text-[#FBBF24]" };
  }
  if (status === "revision_requested") {
    return { dot: "bg-[#FF6B63]", label: "Revisi", textClass: "text-[#FF6B63]" };
  }
  if (status === "rejected") {
    return { dot: "bg-[#FF6B63]", label: "Ditolak", textClass: "text-[#FF6B63]" };
  }
  if (status === "suspended") {
    return { dot: "bg-[#D92D20]", label: "Ditangguhkan", textClass: "text-[#FCA5A5]" };
  }
  return { dot: "bg-[#6B7280]", label: "Belum", textClass: "text-[#A8ABB6]" };
}

const ADMIN_PORTAL_URL =
  process.env.NEXT_PUBLIC_ADMIN_URL || "https://urangdalamesportsumbar.vercel.app";

interface UserProfileDropdownProps {
  isMobileDrawer?: boolean;
  onClose?: () => void;
}

export function UserProfileDropdown({
  isMobileDrawer = false,
  onClose,
}: UserProfileDropdownProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<{
    id: string;
    email: string;
    fullName?: string;
    role?: string;
  } | null>(null);
  const [profiles, setProfiles] = useState<UserProfileItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadProfiles = async () => {
    try {
      const res = await fetch("/api/me/profiles", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setUser(json.user || null);
        setProfiles(Array.isArray(json.profiles) ? json.profiles : []);
      }
    } catch (err) {
      console.warn("Gagal memuat profil pengguna:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadProfiles();

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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
  }, [isOpen]);

  const handleSignOut = async () => {
    try {
      await signOutAction();
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  if (isLoading) {
    return (
      <div className="w-10 h-10 rounded-lg bg-[#14161D] animate-pulse border border-white/12" />
    );
  }

  if (!user) return null;

  const personalProfile =
    profiles.find((p) => p.isPersonal || p.entityType === "player" || p.entityType === "coach") ||
    null;
  const primaryProfile = personalProfile || profiles[0] || null;
  const orgProfiles = personalProfile
    ? profiles.filter((p) => p.id !== personalProfile.id)
    : profiles;
  const teamProfiles = profiles.filter((p) => p.entityType === "team");
  const primaryTeamProfile = teamProfiles[0] || null;
  const eoProfiles = profiles.filter((p) => p.entityType === "organizer");
  const venueProfiles = profiles.filter((p) => p.entityType === "venue");
  const hasApprovedEo = eoProfiles.some((p) => (p.approvalStatus || "approved") === "approved");
  const hasPendingEo = eoProfiles.some((p) => p.approvalStatus === "pending_approval");
  const hasApprovedVenue = venueProfiles.some((p) => (p.approvalStatus || "approved") === "approved");
  const hasPendingVenue = venueProfiles.some((p) => p.approvalStatus === "pending_approval");
  const avatarSrc = primaryProfile?.avatarUrl;
  const initialLetter = (primaryProfile?.displayName || user.fullName || user.email)
    .charAt(0)
    .toUpperCase();
  const isAdmin = user.role === "platform_admin" || user.role === "admin";
  const closeAll = () => {
    setIsOpen(false);
    if (onClose) onClose();
  };

  const hasMultipleProfiles = profiles.length > 1;
  const primaryStatusMeta = getVerificationMicroStatus(primaryProfile?.verificationStatus);
  const verificationHref =
    hasMultipleProfiles || !primaryProfile
      ? "/me/verification"
      : `/me/verification?profile=${primaryProfile.id}`;

  const menuContent = (
    <div className="flex flex-col text-left font-sans">
      {/* Header Identity */}
      <div className="p-4 border-b border-white/12 bg-[#14161D]">
        <div className="flex items-start gap-3">
          <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-white/14 bg-[#0B0C10] shrink-0">
            {avatarSrc ? (
              <Image
                src={avatarSrc}
                alt={primaryProfile?.displayName || "Avatar"}
                fill
                sizes="44px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-white text-base bg-[#D91147]">
                {initialLetter}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-[#F7F6F2] truncate">
                {primaryProfile?.displayName || user.fullName || "Akun Terdaftar"}
              </span>
              {primaryProfile?.entityType === "team" &&
                (primaryProfile.mainGameShort || primaryProfile.mainGameName) && (
                  <span className="px-1.5 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/50 text-[10px] font-mono font-bold text-[#FF8CA8] uppercase shrink-0">
                    {primaryProfile.mainGameShort || primaryProfile.mainGameName}
                  </span>
                )}
              {primaryProfile?.verificationStatus === "verified" && (
                <ShieldCheck className="w-4 h-4 text-[#D8A93A] shrink-0" aria-hidden="true" />
              )}
            </div>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <p className="text-xs font-mono text-[#A8ABB6] truncate">
                {primaryProfile?.esportId || user.email}
              </p>
              {primaryProfile && (
                <span className="inline-flex items-center gap-1 shrink-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${primaryStatusMeta.dot}`}
                    aria-hidden="true"
                  />
                  <span className={`text-[10px] font-mono font-bold ${primaryStatusMeta.textClass}`}>
                    {primaryStatusMeta.label}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Links */}
      <div className="p-2 flex flex-col gap-0.5">
        <Link
          href={primaryProfile ? `/me/card?profile=${primaryProfile.id}` : "/onboarding"}
          onClick={closeAll}
          className="min-h-[40px] flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[#F7F6F2] hover:bg-white/[0.06] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-[#FF4D79]" aria-hidden="true" />
            <span>{primaryProfile ? "Profil & Kartu Saya" : "Buat Kartu ESPORT ID"}</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-[#A8ABB6]" aria-hidden="true" />
        </Link>

        {primaryProfile && (
          <Link
            href={`/me/edit?profile=${primaryProfile.id}`}
            onClick={closeAll}
            className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#F7F6F2] hover:bg-white/[0.06] transition-colors"
          >
            <Edit3 className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
            <span>Edit Profil &amp; Sampul</span>
          </Link>
        )}

        <Link
          href={primaryProfile ? `/me/ecosystem?profile=${primaryProfile.id}` : "/me/ecosystem"}
          onClick={closeAll}
          className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#E5E7EB] hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <Network className="w-4 h-4 text-[#2BB673]" aria-hidden="true" />
          <span>Hub Ekosistem</span>
        </Link>

        <Link
          href={verificationHref}
          onClick={closeAll}
          className="min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#E5E7EB] hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
            <span>Verifikasi Profil</span>
          </span>
          {hasMultipleProfiles && (
            <span className="text-[10px] font-mono text-[#A8ABB6]">
              {profiles.length} Profil
            </span>
          )}
        </Link>

        <Link
          href="/me/bookings"
          onClick={closeAll}
          className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#E5E7EB] hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <CalendarCheck className="w-4 h-4 text-[#A8ABB6]" aria-hidden="true" />
          <span>Riwayat Booking Saya</span>
        </Link>

        {primaryProfile && (
          <Link
            href={`/me/privacy?profile=${primaryProfile.id}`}
            onClick={closeAll}
            className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#A8ABB6] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <Lock className="w-4 h-4 text-[#A8ABB6]" aria-hidden="true" />
            <span>Privasi &amp; Izin Data</span>
          </Link>
        )}

        {/* Workspaces & Co-Managed Organizations */}
        <div className="pt-2 mt-1 border-t border-white/12">
          <span className="px-3 py-1 block text-[10px] font-mono uppercase tracking-wider text-[#A8ABB6]">
            Workspace &amp; Organisasi
          </span>

          <Link
            href="/me/organizer"
            onClick={closeAll}
            className="min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#D8A93A] hover:bg-white/[0.06] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>Workspace EO</span>
            </span>
            {hasApprovedEo ? (
              <span className="px-1.5 py-0.5 rounded bg-[#2BB673]/20 text-[#34D399] font-mono text-[10px] font-bold">
                AKTIF
              </span>
            ) : hasPendingEo ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">
                ACC
              </span>
            ) : null}
          </Link>

          <Link
            href={venueProfiles[0] ? `/me/venue?venue=${venueProfiles[0].id}` : "/me/venue"}
            onClick={closeAll}
            className="min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#F7F6F2] hover:bg-white/[0.06] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Monitor className="w-4 h-4 text-[#FF4D79]" aria-hidden="true" />
              <span>Kelola Booking Venue</span>
            </span>
            {hasApprovedVenue ? (
              <span className="px-1.5 py-0.5 rounded bg-[#2BB673]/20 text-[#34D399] font-mono text-[10px] font-bold">
                AKTIF
              </span>
            ) : hasPendingVenue ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">
                ACC
              </span>
            ) : null}
          </Link>

          {orgProfiles.map((org) => {
            const teamGameTag =
              org.entityType === "team"
                ? org.mainGameShort || org.divisionLabel || org.mainGameName
                : null;
            const orgVerMeta = getVerificationMicroStatus(org.verificationStatus);
            return (
              <Link
                key={org.id}
                href={`/me/card?profile=${org.id}`}
                onClick={closeAll}
                className="min-h-[38px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs text-[#E5E7EB] hover:text-white hover:bg-white/[0.06] transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Building2 className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" aria-hidden="true" />
                  <span className="truncate font-semibold">{org.displayName}</span>
                  {teamGameTag && (
                    <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[9.5px] font-bold uppercase text-[#F7F6F2] shrink-0">
                      {teamGameTag}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[9.5px] font-bold ${orgVerMeta.textClass}`}
                    title={`Status verifikasi: ${orgVerMeta.label}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${orgVerMeta.dot}`}
                      aria-hidden="true"
                    />
                    <span>{orgVerMeta.label}</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#A8ABB6]">
                    {ENTITY_LABEL[org.entityType] || org.entityType}
                  </span>
                </span>
              </Link>
            );
          })}

          {primaryTeamProfile && (
            <Link
              href={`/me/card?profile=${primaryTeamProfile.id}&addDivision=1`}
              onClick={closeAll}
              className="min-h-[38px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#D8A93A] hover:bg-white/[0.06] transition-colors"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>+ Tambah Divisi Game</span>
            </Link>
          )}

          <Link
            href="/onboarding?mode=org"
            onClick={closeAll}
            className="min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#FF4D79] hover:bg-white/[0.06] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Daftarkan Organisasi / EO / Venue</span>
          </Link>
        </div>

        {/* Admin Portal External Link (only for platform_admin) */}
        {isAdmin && (
          <div className="pt-2 mt-1 border-t border-white/12">
            <a
              href={ADMIN_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeAll}
              className="min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-[#D8A93A] hover:bg-white/[0.06] transition-colors"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>Portal Admin Resmi</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Sign Out */}
        <div className="pt-2 mt-1 border-t border-white/12">
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#FF6B63] hover:bg-[#D92D20]/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (isMobileDrawer) {
    return (
      <div className="w-full rounded-xl bg-[#0E1016] border border-white/12 overflow-hidden">
        {menuContent}
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1.5 pl-2 pr-3 rounded-lg bg-[#14161D] hover:bg-[#1C1F29] border border-white/14 transition-colors min-h-[40px] cursor-pointer"
        aria-label="Menu akun dan profil"
        aria-expanded={isOpen}
      >
        <div className="relative w-7 h-7 rounded-md overflow-hidden border border-white/14 bg-[#0B0C10] shrink-0">
          {avatarSrc ? (
            <Image
              src={avatarSrc}
              alt={primaryProfile?.displayName || "Profil"}
              fill
              sizes="28px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs bg-[#D91147]">
              {initialLetter}
            </div>
          )}
        </div>

        <span className="text-xs font-bold text-[#F7F6F2] truncate max-w-[120px]">
          {primaryProfile?.displayName || user.fullName || user.email.split("@")[0]}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#A8ABB6] transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#0E1016] border border-white/14 shadow-2xl overflow-hidden z-50">
          {menuContent}
        </div>
      )}
    </div>
  );
}
