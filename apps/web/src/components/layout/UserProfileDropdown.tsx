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
  mainGameName: string;
  avatarUrl: string | null;
  verificationStatus: string;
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
  organizer: "Event Organizer",
};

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

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const res = await fetch("/api/me/profiles", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (isMounted) {
            setUser(json.user || null);
            setProfiles(Array.isArray(json.profiles) ? json.profiles : []);
          }
        }
      } catch (err) {
        console.warn("Gagal memuat profil pengguna:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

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
    return <div className="w-10 h-10 rounded-xl bg-[#14143A] animate-pulse border border-[#242456]" />;
  }

  if (!user) return null;

  const primaryProfile = profiles[0] || null;
  const orgProfiles = profiles.slice(1);
  const avatarSrc = primaryProfile?.avatarUrl;
  const initialLetter = (primaryProfile?.displayName || user.fullName || user.email)
    .charAt(0)
    .toUpperCase();
  const isAdmin = user.role === "platform_admin" || user.role === "admin";
  const closeAll = () => {
    setIsOpen(false);
    if (onClose) onClose();
  };

  const primaryUrl = primaryProfile
    ? `/${primaryProfile.entityType}/${primaryProfile.slug}`
    : "/onboarding";

  const menuContent = (
    <div className="flex flex-col text-left font-sans">
      {/* Header Identity */}
      <div className="p-4 border-b border-[#242456] bg-[#14143A]">
        <div className="flex items-start gap-3">
          <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-[#242456] bg-[#05051A] shrink-0">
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
              <span className="font-bold text-sm text-white truncate">
                {primaryProfile?.displayName || user.fullName || "Akun Terdaftar"}
              </span>
              {primaryProfile?.verificationStatus === "verified" && (
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
              )}
            </div>
            <p className="text-xs font-mono text-[#8E97B4] truncate">
              {primaryProfile?.esportId || user.email}
            </p>
          </div>
        </div>
      </div>

      {/* Main Links */}
      <div className="p-2 flex flex-col gap-1">
        <Link
          href={primaryUrl}
          onClick={closeAll}
          className="min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-white hover:bg-[#14143A] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-[#FF4D79]" />
            <span>{primaryProfile ? "Profil & Kartu Saya" : "Buat Kartu Profil"}</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-[#8E97B4]" />
        </Link>

        <Link
          href="/me/ecosystem"
          onClick={closeAll}
          className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-white hover:bg-[#14143A] transition-colors"
        >
          <Network className="w-4 h-4 text-[#2BB673]" />
          <span>Pusat Ekosistem &amp; Roster</span>
        </Link>

        {primaryProfile && (
          <>
            <Link
              href={`${primaryUrl}?action=edit`}
              onClick={closeAll}
              className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#C8CEEA] hover:text-white hover:bg-[#14143A] transition-colors"
            >
              <Edit3 className="w-4 h-4 text-[#8E97B4]" />
              <span>Edit Data &amp; Foto</span>
            </Link>
            <Link
              href={`${primaryUrl}?action=verify`}
              onClick={closeAll}
              className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#C8CEEA] hover:text-white hover:bg-[#14143A] transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>Status Verifikasi Resmi</span>
            </Link>
            <Link
              href={`${primaryUrl}?action=privacy`}
              onClick={closeAll}
              className="min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#C8CEEA] hover:text-white hover:bg-[#14143A] transition-colors"
            >
              <Lock className="w-4 h-4 text-[#8E97B4]" />
              <span>Privasi &amp; Izin Data</span>
            </Link>
          </>
        )}

        {/* Co-Managed Organizations Switcher */}
        <div className="pt-2 mt-1 border-t border-[#242456]">
          <span className="px-3 py-1 block text-[11px] font-mono uppercase tracking-wider text-[#8E97B4]">
            Organisasi yang Dikelola
          </span>
          {orgProfiles.map((org) => (
            <Link
              key={org.id}
              href={`/${org.entityType}/${org.slug}`}
              onClick={closeAll}
              className="min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs text-[#C8CEEA] hover:text-white hover:bg-[#14143A] transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Building2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span className="truncate font-semibold">{org.displayName}</span>
              </span>
              <span className="text-[11px] font-mono text-[#8E97B4] shrink-0">
                {ENTITY_LABEL[org.entityType] || org.entityType}
              </span>
            </Link>
          ))}
          <Link
            href="/me/organizer"
            onClick={closeAll}
            className="min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#F7D774] hover:bg-[#14143A] transition-colors"
          >
            <Building2 className="w-4 h-4" />
            <span>Workspace Event Organizer</span>
          </Link>
          <Link
            href="/onboarding?mode=org"
            onClick={closeAll}
            className="min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#FF4D79] hover:bg-[#14143A] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Daftarkan Organisasi / EO</span>
          </Link>
        </div>

        {/* Admin Portal External Link (only for platform_admin) */}
        {isAdmin && (
          <div className="pt-2 mt-1 border-t border-[#242456]">
            <a
              href={ADMIN_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeAll}
              className="min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#D4AF37] hover:bg-[#14143A] transition-colors"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                <span>Portal Admin Resmi</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Sign Out */}
        <div className="pt-2 mt-1 border-t border-[#242456]">
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#F87171] hover:bg-[#F04438]/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (isMobileDrawer) {
    return (
      <div className="w-full rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-hidden">
        {menuContent}
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1.5 pl-2 pr-3 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] transition-colors min-h-[40px] cursor-pointer"
        aria-label="Menu akun dan profil"
        aria-expanded={isOpen}
      >
        <div className="relative w-7 h-7 rounded-lg overflow-hidden border border-[#242456] bg-[#05051A] shrink-0">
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

        <span className="text-xs font-bold text-white truncate max-w-[120px]">
          {primaryProfile?.displayName || user.fullName || user.email.split("@")[0]}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8E97B4] transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-76 rounded-2xl bg-[#0C0C26] border border-[#242456] shadow-2xl overflow-hidden z-50">
          {menuContent}
        </div>
      )}
    </div>
  );
}
