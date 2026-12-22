"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Trophy,
  Crown,
  ShieldCheck,
  MapPin,
  Search,
  Award,
  Users,
  GraduationCap,
  Gamepad2,
  Sparkles,
  BookOpen,
} from "lucide-react";
import type { LeaderboardEntry } from "@/lib/services/ratings";
import { OFFICIAL_GAMES } from "@/data/games";
import { REGIONS_DETAIL } from "@/data/regions";
import { EsportCard } from "@/components/card/EsportCard";
import { mapVerificationToCard, type CardEntityType, type CardRarity } from "@/types/card";

interface LeaderboardClientProps {
  players: LeaderboardEntry[];
  teams: LeaderboardEntry[];
  coaches: LeaderboardEntry[];
  organizers: LeaderboardEntry[];
}

export function LeaderboardClient({
  players,
  teams,
  coaches,
  organizers,
}: LeaderboardClientProps) {
  const [activeTab, setActiveTab] = useState<"player" | "team" | "coach" | "organizer">("player");
  const [gameFilter, setGameFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [search, setSearch] = useState("");

  const rawList =
    activeTab === "team"
      ? teams
      : activeTab === "coach"
      ? coaches
      : activeTab === "organizer"
      ? organizers
      : players;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawList
      .filter((e) => {
        if (gameFilter !== "all" && !e.gameName.toLowerCase().includes(gameFilter.toLowerCase())) {
          return false;
        }
        if (regionFilter !== "all" && e.regionCode !== regionFilter) return false;
        if (q) {
          const hay = `${e.displayName} ${e.ign || ""} ${e.regionName} ${e.gameName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [rawList, gameFilter, regionFilter, search]);

  const top3 = filtered.slice(0, 3);

  const entryToCardProps = (entry: LeaderboardEntry) => ({
    type: entry.entityType as CardEntityType,
    rarity: (entry.rarityTier as CardRarity) || "rookie",
    verification: mapVerificationToCard(entry.verificationStatus),
    data: {
      slug: entry.slug,
      esportId: entry.esportId,
      displayName: entry.displayName,
      teamName: entry.entityType === "team" ? entry.displayName : undefined,
      ign: entry.ign || undefined,
      role: entry.roleName || undefined,
      avatarUrl: entry.avatarUrl || undefined,
      logoUrl:
        entry.entityType === "team" || entry.entityType === "organizer"
          ? entry.avatarUrl || undefined
          : undefined,
      game: entry.gameName,
      region: { name: entry.regionName, code: entry.regionCode },
      rating: {
        ovr: entry.ovr,
        esbrPoints: entry.esbrPoints,
        peakOvr: entry.peakOvr,
        matchesPlayed: entry.matchesPlayed,
        wins: entry.wins,
        losses: entry.losses,
        mvpCount: entry.mvpCount,
        podiumCount: entry.podiumCount,
        isProvisional: entry.isProvisional,
        subStats: entry.subStats,
      },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      {/* ANALYTICS COMMAND HERO */}
      <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#121933] via-[#0B0F22] to-[#070916] p-6 sm:p-10">
        <div
          className="absolute -top-24 right-0 w-[440px] h-[340px] pointer-events-none opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(212,175,55,0.45), rgba(56,189,248,0.22), transparent 70%)",
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F7D774] text-xs font-mono font-bold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              ESBR V1 • Sistem Peringkat Terhubung
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-tight mt-3 leading-[1.02]">
              Peringkat &amp; <span className="text-[#F7D774]">OVR Rating</span> Sumbar
            </h1>
            <p className="text-sm text-[#CBD5E1] mt-3 leading-relaxed">
              Peringkat resmi Atlet, Tim, Pelatih, dan Event Organizer se-Sumatera Barat. Rating
              Tim terhitung otomatis dari kekuatan roster Pemain aktif; Rating Pelatih terhubung ke
              pertumbuhan OVR pemain dan rekor kemenangan tim asuhannya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/rating-rules"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C454] text-[#090B17] text-xs font-extrabold inline-flex items-center gap-2 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Baca Formula &amp; Ketentuan Rating</span>
            </Link>
            <Link
              href="/tournaments"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <Trophy className="w-4 h-4 text-[#F7D774]" />
              <span>Ikuti Turnamen Rated</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ENTITY TABS + FILTERS */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "player", label: `Atlet (${players.length})`, icon: Gamepad2 },
            { id: "team", label: `Tim (${teams.length})`, icon: Users },
            { id: "coach", label: `Pelatih (${coaches.length})`, icon: GraduationCap },
            { id: "organizer", label: `Event Organizer (${organizers.length})`, icon: Sparkles },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id as any)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === id
                  ? "bg-[#D91147] text-white shadow-[0_6px_20px_rgba(217,17,71,0.35)]"
                  : "bg-[#0D1124] border border-white/10 text-[#94A3B8] hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="p-3.5 rounded-2xl bg-[#0D1124] border border-white/10 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 flex items-center gap-2 px-3.5 h-10 rounded-xl bg-[#070A16] border border-white/10">
            <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
            <input
              id="leaderboard-search"
              name="leaderboard_search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, IGN, atau tim..."
              className="w-full bg-transparent text-xs text-white placeholder-[#64748B] outline-none"
            />
          </div>

          <select
            id="leaderboard-game"
            name="leaderboard_game"
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
            aria-label="Filter Game"
            className="md:col-span-3 h-10 px-3 rounded-xl bg-[#070A16] border border-white/10 text-xs text-white"
          >
            <option value="all">Semua Cabang Game</option>
            {OFFICIAL_GAMES.map((g) => (
              <option key={g.id} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            id="leaderboard-region"
            name="leaderboard_region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Filter Wilayah"
            className="md:col-span-3 h-10 px-3 rounded-xl bg-[#070A16] border border-white/10 text-xs text-white"
          >
            <option value="all">Semua 19 Kab/Kota</option>
            {REGIONS_DETAIL.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* EMPTY STATE OR TOP-3 EA FC CARD PODIUM + TABLE */}
      {filtered.length === 0 ? (
        <div className="p-14 rounded-3xl bg-[#0D1124] border border-white/10 text-center flex flex-col items-center gap-3">
          <Trophy className="w-12 h-12 text-[#F7D774]/45" />
          <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
            Belum Ada Profil di Kategori Ini
          </h2>
          <p className="text-xs text-[#94A3B8] max-w-md">
            Daftarkan kartu identitas dan ikuti turnamen ber-rating untuk naik ke puncak klasemen
            Sumatera Barat.
          </p>
        </div>
      ) : (
        <>
          {/* TOP 3 EA FC COLLECTOR CARD SHOWCASE (centered gracefully for 1, 2, or 3+ ranked entries) */}
          <section className="flex flex-wrap justify-center items-end gap-6 pt-2">
            {(top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3).map((entry) => {
              if (!entry) return null;
              const isFirst = entry.rank === 1;
              const props = entryToCardProps(entry);
              return (
                <div
                  key={entry.profileId}
                  className={`w-full sm:w-[320px] p-5 rounded-3xl border flex flex-col items-center gap-4 relative overflow-hidden ${
                    isFirst
                      ? "bg-gradient-to-b from-[#231B0B] via-[#10142A] to-[#0A0D1C] border-[#F7D774]/55 md:-translate-y-2 shadow-[0_18px_48px_rgba(212,175,55,0.2)]"
                      : "bg-gradient-to-b from-[#151B32] to-[#0A0D1C] border-white/12"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isFirst && <Crown className="w-5 h-5 text-[#F7D774]" />}
                    <span
                      className={`px-3 py-0.5 rounded-full text-xs font-mono font-extrabold ${
                        isFirst
                          ? "bg-[#F7D774] text-[#0A0D1C]"
                          : "bg-white/10 text-white border border-white/15"
                      }`}
                    >
                      RANK #{entry.rank} • {entry.esbrPoints} ESBR
                    </span>
                  </div>

                  <EsportCard {...props} size="sm" interactive={true} />

                  <Link
                    href={`/${entry.entityType}/${entry.slug}`}
                    className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 text-xs font-bold text-white text-center inline-flex items-center justify-center transition-colors"
                  >
                    Buka Profil &amp; Riwayat Match →
                  </Link>
                </div>
              );
            })}
          </section>

          {/* FULL RANKINGS TABLE */}
          <section className="rounded-3xl bg-[#0D1124] border border-white/10 overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold uppercase text-white">
                Tabel Klasemen Lengkap ({filtered.length})
              </h2>
              <span className="text-[11px] font-mono text-[#94A3B8]">
                Diurutkan berdasarkan OVR &amp; ESBR Points
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#070A16] text-[11px] font-mono uppercase text-[#94A3B8]">
                    <th className="py-3.5 px-4 text-center w-16">#</th>
                    <th className="py-3.5 px-4">Entitas</th>
                    <th className="py-3.5 px-4">Game &amp; Wilayah</th>
                    <th className="py-3.5 px-4 text-center">Match (W-L)</th>
                    <th className="py-3.5 px-4 text-center">ESBR Pts</th>
                    <th className="py-3.5 px-4 text-right">OVR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-xs">
                  {filtered.map((item) => (
                    <tr
                      key={item.profileId}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center font-heading font-extrabold text-sm">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-lg ${
                            item.rank === 1
                              ? "bg-[#F7D774] text-[#090B17]"
                              : item.rank === 2
                              ? "bg-[#CBD5E1] text-[#090B17]"
                              : item.rank === 3
                              ? "bg-[#D4956A] text-[#090B17]"
                              : "bg-white/5 text-[#94A3B8] font-mono text-xs"
                          }`}
                        >
                          {item.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/${item.entityType}/${item.slug}`}
                          className="flex items-center gap-2.5 group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-heading text-base font-bold text-white group-hover:text-[#F7D774] truncate">
                                {item.ign || item.displayName}
                              </span>
                              {item.verificationStatus === "verified" && (
                                <ShieldCheck className="w-3.5 h-3.5 text-[#F7D774] shrink-0" />
                              )}
                              {item.isProvisional && (
                                <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono text-[#94A3B8]">
                                  PRO
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-[#94A3B8] block">
                              {item.esportId} • {item.rarityTier.toUpperCase()}
                            </span>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-white font-semibold block">{item.gameName}</span>
                        <span className="text-[11px] text-[#94A3B8] inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#F7D774]" />
                          {item.regionName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-[#CBD5E1]">
                        {item.matchesPlayed} ({item.wins}W-{item.losses}L)
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-white">
                        {item.esbrPoints}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="inline-flex items-center justify-center min-w-[44px] px-2.5 py-1 rounded-xl bg-[#D91147]/20 border border-[#D91147]/50 font-heading text-lg font-extrabold text-[#F7D774] tabular-nums">
                          {item.ovr}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
