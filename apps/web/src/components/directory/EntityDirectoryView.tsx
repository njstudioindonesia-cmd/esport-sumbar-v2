"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  Users,
  Gamepad2,
  Building,
  GraduationCap,
  Flame,
  Award,
  UserPlus,
  ChevronRight,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { REGIONS_DETAIL } from "@/data/regions";
import { OFFICIAL_GAMES } from "@/data/games";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { EntityType } from "@/lib/supabase/database.types";

interface EntityDirectoryViewProps {
  entityType: EntityType;
  title: string;
  subtitle: string;
  initialProfiles: UnifiedProfileDetail[];
}

export function EntityDirectoryView({
  entityType,
  title,
  subtitle,
  initialProfiles,
}: EntityDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedGame, setSelectedGame] = useState("all");
  const [selectedVerif, setSelectedVerif] = useState<"all" | "verified" | "pending" | "unverified">(
    "all"
  );

  const filteredProfiles = useMemo(() => {
    return initialProfiles.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.displayName.toLowerCase().includes(q) ||
        (p.ign && p.ign.toLowerCase().includes(q)) ||
        (p.esportId && p.esportId.toLowerCase().includes(q));

      const matchRegion =
        selectedRegion === "all" ||
        p.regionCode === selectedRegion ||
        p.regionId === selectedRegion;
      const matchGame =
        selectedGame === "all" ||
        p.mainGameId === selectedGame ||
        p.mainGameShort === selectedGame;
      const isPending =
        p.verificationStatus === "submitted" || p.verificationStatus === "under_review";
      const isVerified = p.verificationStatus === "verified";
      const matchVerif =
        selectedVerif === "all" ||
        (selectedVerif === "verified" && isVerified) ||
        (selectedVerif === "pending" && isPending) ||
        (selectedVerif === "unverified" && !isVerified && !isPending);

      return matchSearch && matchRegion && matchGame && matchVerif;
    });
  }, [initialProfiles, searchQuery, selectedRegion, selectedGame, selectedVerif]);

  const EntityIcon =
    entityType === "player"
      ? Gamepad2
      : entityType === "coach"
      ? Award
      : entityType === "team"
      ? Users
      : entityType === "community"
      ? Flame
      : entityType === "venue"
      ? Building
      : GraduationCap;

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 lg:pb-14">
        <div className="flex flex-col gap-2 mb-8">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79]">
              Direktori Resmi
            </span>
            <span className="text-xs font-mono text-[#8E97B4]">
              • {filteredProfiles.length} Terdaftar
            </span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight flex items-center gap-3">
            <EntityIcon className="w-8 h-8 text-[#FF4D79] shrink-0" />
            <span>{title}</span>
          </h1>
          <p className="text-sm text-[#8E97B4] max-w-2xl leading-relaxed">{subtitle}</p>
        </div>

        {/* Crisp Matte Filter Bar */}
        <div className="p-4 mb-8 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="w-4 h-4 text-[#8E97B4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, IGN, atau ESPORT ID..."
              className="w-full min-h-[42px] bg-[#14143A] border border-[#242456] focus:border-[#D91147] rounded-xl pl-10 pr-3 text-xs text-white placeholder:text-[#8E97B4] outline-none"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-[#8E97B4] shrink-0">
              <Filter className="w-3.5 h-3.5 text-[#FF4D79]" />
              Filter:
            </span>

            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="flex-1 sm:w-44 min-h-[42px] bg-[#14143A] border border-[#242456] text-xs text-white rounded-xl px-3 outline-none"
            >
              <option value="all">Semua Wilayah (19)</option>
              {REGIONS_DETAIL.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>

            <select
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value)}
              className="flex-1 sm:w-40 min-h-[42px] bg-[#14143A] border border-[#242456] text-xs text-white rounded-xl px-3 outline-none"
            >
              <option value="all">Semua Game</option>
              {OFFICIAL_GAMES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName}
                </option>
              ))}
            </select>

            <select
              value={selectedVerif}
              onChange={(e) => setSelectedVerif(e.target.value as any)}
              className="flex-1 sm:w-36 min-h-[42px] bg-[#14143A] border border-[#242456] text-xs text-white rounded-xl px-3 outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="verified">Terverifikasi</option>
              <option value="pending">Proses Telaah</option>
              <option value="unverified">Belum Verifikasi</option>
            </select>
          </div>
        </div>

        {/* Grid of Consistent 5:7 EsportCards */}
        {filteredProfiles.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center flex flex-col items-center gap-3">
            <Users className="w-9 h-9 text-[#8E97B4]" />
            <h3 className="font-heading text-xl font-bold uppercase text-white">
              Belum Ada Profil Terdaftar
            </h3>
            <p className="text-xs text-[#8E97B4] max-w-md leading-relaxed">
              Daftarkan akun dan terbitkan identitas digital Anda sekarang untuk tampil pada
              direktori resmi ESPORT SUMBAR.
            </p>
            <Link
              href="/register"
              className="min-h-[44px] mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Daftarkan Profil Anda</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
            {filteredProfiles.map((p) => {
              const card = mapProfileToCardVariantItem(p);
              const path = `/${entityType}/${p.slug}`;
              return (
                <div key={p.id} className="w-[250px] flex flex-col items-center gap-2.5">
                  <EsportCard
                    type={card.type}
                    rarity={card.rarity}
                    verification={card.verification}
                    data={card.data}
                    size="sm"
                    interactive={true}
                  />
                  <Link
                    href={path}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 text-xs font-semibold text-white flex items-center justify-between transition-colors"
                  >
                    <span className="truncate">{p.ign || p.displayName}</span>
                    <ChevronRight className="w-4 h-4 text-[#FF4D79] shrink-0" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
