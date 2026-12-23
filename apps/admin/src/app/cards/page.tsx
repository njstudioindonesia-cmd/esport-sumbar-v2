"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RotateCcw,
  Crown,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { SpecialHoloCardPreview } from "@/components/SpecialHoloCardPreview";
import {
  assignSpecialCardAction,
  listSpecialCardCandidatesAction,
  type SpecialCardCandidateItem,
} from "@/app/actions/special-cards";
import {
  ORDERED_SPECIAL_CARDS,
  getSpecialCardMeta,
  type SpecialCardType,
} from "@esport-sumbar/domain";

const PUBLIC_WEB_URL =
  process.env.NEXT_PUBLIC_WEB_APP_URL || "https://esport-sumbar-v2.vercel.app";

const LABEL_PRESETS = [
  "OFFICIAL PARTNER",
  "PREMIER EO",
  "OFFICIAL ARENA",
  "ELITE SQUAD",
  "FOUNDING COMMUNITY",
  "HALL OF LEGENDS",
  "MVP SUMBAR 2026",
  "OFFICIAL AMBASSADOR",
];

const ENTITY_TYPE_LABELS: Record<string, string> = {
  player: "Atlet",
  team: "Tim",
  coach: "Pelatih",
  organizer: "EO",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
};

const COMPETITIVE_ENTITIES = new Set(["player", "team", "coach"]);

type FilterTab =
  | "all"
  | "granted"
  | "player"
  | "team"
  | "coach"
  | "organizer"
  | "community"
  | "venue"
  | "campus"
  | "school";

export default function AdminSpecialCardsVaultPage() {
  const [items, setItems] = useState<SpecialCardCandidateItem[]>([]);
  const [countsByEntity, setCountsByEntity] = useState<Record<string, number>>({});
  const [totalCount, setTotalCount] = useState(0);
  const [grantedCount, setGrantedCount] = useState(0);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Filters across ALL 8 card-holding entity types
  const [tab, setTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Studio selection
  const [selectedProfile, setSelectedProfile] = useState<SpecialCardCandidateItem | null>(null);
  const [chosenCardType, setChosenCardType] = useState<SpecialCardType>("black_card");
  const [customLabel, setCustomLabel] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 260);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCandidates = useCallback(
    async (opts?: { search?: string; entityType?: FilterTab; syncSelectedId?: string }) => {
      setLoading(true);
      try {
        const activeTab = opts?.entityType ?? tab;
        const activeSearch = opts?.search ?? debouncedSearch;
        const res = await listSpecialCardCandidatesAction({
          search: activeSearch || undefined,
          entityType: activeTab,
        });

        if (res.success) {
          setItems(res.items);
          setCountsByEntity(res.countsByEntity);
          setTotalCount(res.totalCount);
          setGrantedCount(res.grantedCount);
          setMigrationRequired(res.migrationRequired);

          setSelectedProfile((prev) => {
            const targetId = opts?.syncSelectedId || prev?.id;
            if (targetId) {
              const updatedMatch = res.items.find((i) => i.id === targetId);
              if (updatedMatch) {
                if (opts?.syncSelectedId) {
                  setChosenCardType(updatedMatch.specialCardType || "black_card");
                  setCustomLabel(updatedMatch.specialCardLabel || "");
                }
                return updatedMatch;
              }
              if (prev && !opts?.syncSelectedId) {
                return prev;
              }
            }
            const firstItem = res.items[0] || null;
            if (firstItem) {
              setChosenCardType(firstItem.specialCardType || "black_card");
              setCustomLabel(firstItem.specialCardLabel || "");
            }
            return firstItem;
          });
        } else if (res.error) {
          setNotice({ type: "err", text: res.error });
        }
      } finally {
        setLoading(false);
      }
    },
    [tab, debouncedSearch]
  );

  useEffect(() => {
    loadCandidates({ search: debouncedSearch, entityType: tab });
  }, [tab, debouncedSearch, loadCandidates]);

  const handleSelectProfile = (p: SpecialCardCandidateItem) => {
    setSelectedProfile(p);
    setChosenCardType(p.specialCardType || "black_card");
    setCustomLabel(p.specialCardLabel || "");
    setNotice(null);
  };

  // Instant client-side refinement while server search settles (also matches gameName / regionName)
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.displayName.toLowerCase().includes(q) ||
        (item.ign || "").toLowerCase().includes(q) ||
        item.esportId.toLowerCase().includes(q) ||
        item.regionName.toLowerCase().includes(q) ||
        item.entityType.toLowerCase().includes(q) ||
        (ENTITY_TYPE_LABELS[item.entityType] || "").toLowerCase().includes(q) ||
        item.gameName.toLowerCase().includes(q) ||
        item.gameShort.toLowerCase().includes(q)
    );
  }, [items, search]);

  const handleGrantCard = async () => {
    if (!selectedProfile) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await assignSpecialCardAction({
        profileId: selectedProfile.id,
        specialCardType: chosenCardType,
        specialCardLabel: customLabel.trim() || null,
      });
      if (res.success) {
        setNotice({
          type: "ok",
          text: res.message || "Kartu khusus berhasil dianugerahkan dan notifikasi terkirim!",
        });
        await loadCandidates({
          search: debouncedSearch,
          entityType: tab,
          syncSelectedId: selectedProfile.id,
        });
      } else {
        setNotice({ type: "err", text: res.error || "Gagal memberikan kartu khusus." });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeCard = async () => {
    if (!selectedProfile || !selectedProfile.specialCardType) return;
    if (
      !confirm(
        `Cabut kartu khusus dari "${selectedProfile.ign || selectedProfile.displayName}" dan kembalikan ke kartu standar?`
      )
    ) {
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await assignSpecialCardAction({
        profileId: selectedProfile.id,
        specialCardType: null,
        specialCardLabel: null,
      });
      if (res.success) {
        setCustomLabel("");
        setNotice({
          type: "ok",
          text: res.message || "Kartu khusus berhasil dicabut ke kartu standar.",
        });
        await loadCandidates({
          search: debouncedSearch,
          entityType: tab,
          syncSelectedId: selectedProfile.id,
        });
      } else {
        setNotice({ type: "err", text: res.error || "Gagal mencabut kartu khusus." });
      }
    } finally {
      setSaving(false);
    }
  };

  const selectedCardSpec = getSpecialCardMeta(chosenCardType);
  const selectedIsCompetitive = selectedProfile
    ? COMPETITIVE_ENTITIES.has(selectedProfile.entityType)
    : true;

  const filterTabs: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: `Semua (${totalCount})` },
    { id: "granted", label: `Pemegang Kartu (${grantedCount})` },
    { id: "player", label: `Atlet (${countsByEntity.player ?? 0})` },
    { id: "team", label: `Tim (${countsByEntity.team ?? 0})` },
    { id: "coach", label: `Pelatih (${countsByEntity.coach ?? 0})` },
    { id: "organizer", label: `EO (${countsByEntity.organizer ?? 0})` },
    { id: "community", label: `Komunitas (${countsByEntity.community ?? 0})` },
    { id: "venue", label: `Venue (${countsByEntity.venue ?? 0})` },
    { id: "campus", label: `Kampus (${countsByEntity.campus ?? 0})` },
    { id: "school", label: `Sekolah (${countsByEntity.school ?? 0})` },
  ];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 sm:py-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#D8A93A]/20 border border-[#D8A93A]/45 text-[#FDE68A] text-[10px] font-mono font-bold uppercase tracking-wider">
              OTORITAS EKSKLUSIF ADMIN · 8 ENTITAS &amp; 5 KASTA HOLOGRAM
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white flex items-center gap-2.5 mt-1.5">
              <Sparkles className="w-7 h-7 text-[#D8A93A]" aria-hidden="true" />
              <span>Studio Kartu Khusus Hologram</span>
            </h1>
            <p className="text-xs text-[#A8ABB6] mt-1 max-w-2xl leading-relaxed">
              Anugerahkan 5 edisi border hologram eksklusif (urutan kasta: Black Card &gt; Legends &gt; Pro &gt; Official &gt; Gold Esport Sumbar) kepada semua pemilik kartu ekosistem (Atlet, Tim, Pelatih, EO, Komunitas, Venue, Kampus, Sekolah). Pemberian kartu langsung mengirim notifikasi real-time ke akun penerima tanpa mengubah OVR murni pertandingan.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadCandidates({ search: debouncedSearch, entityType: tab })}
            disabled={loading}
            className="min-h-[42px] px-4 rounded-xl bg-[#14161D] hover:bg-[#1C1F29] border border-white/[0.09] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer self-start md:self-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#D8A93A] ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Segarkan Data</span>
          </button>
        </div>

        {/* MIGRATION WARNING BANNER IF V10 SQL NOT YET RUN */}
        {migrationRequired && (
          <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-amber-100">
                Migrasi SQL V10 Belum Dijalankan di Supabase
              </p>
              <p className="mt-1 text-amber-200/90 leading-relaxed">
                Pratinjau 5 kartu hologram sudah aktif, tetapi kolom{" "}
                <code className="text-white font-mono">special_card_type</code> belum ada di tabel{" "}
                <code className="text-white font-mono">public.profiles</code>. Jalankan file{" "}
                <code className="text-white font-mono">
                  supabase/migrations/20261223000003_v10_special_hologram_cards_and_rating_purity.sql
                </code>{" "}
                di Supabase SQL Editor agar pemberian kartu tersimpan permanen.
              </p>
            </div>
          </div>
        )}

        {/* TOAST NOTICE */}
        {notice && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              notice.type === "ok"
                ? "bg-[#2BB673]/12 border-[#2BB673]/40 text-[#6EE7B7]"
                : "bg-rose-500/12 border-rose-500/40 text-rose-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="underline font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] rounded"
            >
              Tutup
            </button>
          </div>
        )}

        {/* ================================================================ */}
        {/* 5-KASTA HOLOGRAPHIC LINEUP GALLERY (DESCENDING HIERARCHY #1 -> #5) */}
        {/* ================================================================ */}
        <section className="rounded-2xl bg-[#11131A] border border-white/[0.09] p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
              <h2 className="font-heading text-base font-extrabold uppercase tracking-wider text-white">
                Hierarki 5 Kasta Kartu Khusus Hologram (Tertinggi ke Turunannya)
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#A8ABB6]">
              Klik kartu untuk memilih edisi di Studio
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 justify-items-center">
            {ORDERED_SPECIAL_CARDS.map((card) => {
              const isSelected = chosenCardType === card.type;
              return (
                <button
                  key={card.type}
                  type="button"
                  onClick={() => setChosenCardType(card.type)}
                  className={`group w-full p-3 rounded-2xl border flex flex-col items-center gap-2.5 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] ${
                    isSelected
                      ? "bg-[#1B1E2A] border-[#D8A93A] shadow-[0_0_0_1px_rgba(216,169,58,0.45)]"
                      : "bg-[#14161D]/70 border-white/[0.08] hover:border-white/25"
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-white/10 font-bold text-[#FDE68A]">
                      #{card.kastaRank}
                    </span>
                    <span className="text-[#A8ABB6] uppercase truncate max-w-[110px]">
                      {card.kastaRank === 1 ? "TERTINGGI" : card.kastaLabel}
                    </span>
                  </div>

                  <SpecialHoloCardPreview
                    cardType={card.type}
                    entityType={selectedProfile?.entityType || "player"}
                    displayName={selectedProfile?.displayName || card.name}
                    ign={selectedProfile?.ign || card.shortLabel}
                    ovr={selectedProfile?.ovr ?? 58}
                    roleName={selectedProfile?.roleName || "FLEX"}
                    gameShort={selectedProfile?.gameShort || "MLBB"}
                    regionCode={selectedProfile?.regionCode || "PDG"}
                    esportId={selectedProfile?.esportId || "ESB-PDG-PL-00001"}
                    avatarUrl={selectedProfile?.avatarUrl}
                    isVerified={selectedProfile?.verificationStatus === "verified"}
                    customLabel={isSelected ? customLabel : card.defaultSubLabel}
                    size="mini"
                  />

                  <div className="w-full">
                    <div className="font-heading text-sm font-black uppercase text-white">
                      {card.name}
                    </div>
                    <div className="text-[10px] text-[#A8ABB6] line-clamp-1 mt-0.5">
                      {card.silhouetteName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* MAIN WORKBENCH: 8-ENTITY CARD PICKER (LEFT) + HOLOGRAM STUDIO    */}
        {/* ================================================================ */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT 7 COLS: SEARCHABLE 8-ENTITY CARD HOLDER PICKER */}
          <div className="xl:col-span-7 rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter tipe entitas pemilik kartu">
              {filterTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] ${
                    tab === t.id
                      ? "bg-[#D91147] text-white"
                      : "bg-[#1C1F29] text-[#A8ABB6] hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 text-[#A8ABB6] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Cari pemilik kartu ekosistem"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, IGN, tim, komunitas, EO, venue, atau ESPORT ID..."
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#1C1F29] border border-white/[0.12] text-xs text-white placeholder:text-[#8B8F9C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              />
            </div>

            {loading ? (
              <div className="py-12 text-center text-xs text-[#A8ABB6]">
                Memuat daftar pemilik kartu dari Supabase...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#A8ABB6] flex flex-col items-center gap-2">
                <Users className="w-8 h-8 text-[#8B8F9C]/60" aria-hidden="true" />
                <span>Tidak ada pemilik kartu yang cocok pada filter ini.</span>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-white/[0.07] max-h-[540px] overflow-y-auto pr-1">
                {filteredItems.map((p) => {
                  const active = p.id === selectedProfile?.id;
                  const heldMeta = p.specialCardType
                    ? getSpecialCardMeta(p.specialCardType)
                    : null;
                  const isComp = COMPETITIVE_ENTITIES.has(p.entityType);

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectProfile(p)}
                      className={`w-full text-left py-3 px-3 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A] ${
                        active
                          ? "bg-[#D91147]/15 border border-[#D91147]/50"
                          : "hover:bg-white/[0.03] border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#1C1F29] border border-white/10 shrink-0 flex items-center justify-center font-heading font-bold text-sm text-[#D8A93A]">
                          {p.avatarUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={p.avatarUrl}
                              alt={p.displayName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (p.ign || p.displayName).slice(0, 2).toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-heading text-base font-extrabold uppercase text-white truncate">
                              {p.ign || p.displayName}
                            </span>
                            {p.verificationStatus === "verified" && (
                              <ShieldCheck
                                className="w-3.5 h-3.5 text-[#D8A93A] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#A8ABB6] truncate">
                            {ENTITY_TYPE_LABELS[p.entityType] || p.entityType} &bull; {p.displayName} &bull;{" "}
                            {isComp ? `${p.gameShort} • ` : ""}
                            {p.regionName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {heldMeta ? (
                          <span
                            className="px-2 py-0.5 rounded-md font-mono text-[10px] font-extrabold uppercase border"
                            style={{
                              borderColor: `${heldMeta.primaryAccent}80`,
                              color: heldMeta.primaryAccent,
                              backgroundColor: `${heldMeta.primaryAccent}1A`,
                            }}
                          >
                            #{heldMeta.kastaRank} {heldMeta.shortLabel}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.05] text-[#A8ABB6] font-mono text-[10px] uppercase">
                            Standar
                          </span>
                        )}
                        {isComp ? (
                          <span className="font-heading text-lg font-black text-[#D8A93A] tabular-nums w-8 text-right">
                            {p.ovr}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-white/[0.06] font-mono text-[10px] font-bold text-[#D5D7E0] uppercase w-12 text-center">
                            {p.regionCode}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT 5 COLS: LIVE HOLOGRAPHIC GRANT STUDIO */}
          <div className="xl:col-span-5 rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-5 sticky top-6">
            {!selectedProfile ? (
              <div className="py-16 text-center text-xs text-[#A8ABB6]">
                Pilih salah satu pemilik kartu di sebelah kiri untuk membuka Studio Kartu Khusus.
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#D8A93A]">
                      TARGET PENERIMA KARTU ({ENTITY_TYPE_LABELS[selectedProfile.entityType] || selectedProfile.entityType})
                    </span>
                    <h2 className="font-heading text-xl font-black uppercase text-white truncate">
                      {selectedProfile.ign || selectedProfile.displayName}
                    </h2>
                    {selectedIsCompetitive ? (
                      <p className="text-[11px] font-mono text-[#A8ABB6]">
                        {selectedProfile.esportId} &bull; OVR Murni: {selectedProfile.ovr} (
                        {selectedProfile.matchesPlayed} match)
                      </p>
                    ) : (
                      <p className="text-[11px] font-mono text-[#A8ABB6]">
                        {selectedProfile.esportId} &bull;{" "}
                        {ENTITY_TYPE_LABELS[selectedProfile.entityType] || selectedProfile.entityType}{" "}
                        &bull; {selectedProfile.regionName}
                      </p>
                    )}
                  </div>
                  <a
                    href={`${PUBLIC_WEB_URL}/${selectedProfile.entityType}/${selectedProfile.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-white/10 text-[11px] font-semibold text-white inline-flex items-center gap-1 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                  >
                    <span>Profil</span>
                    <ExternalLink className="w-3 h-3 text-[#D8A93A]" aria-hidden="true" />
                  </a>
                </div>

                {/* LIVE INTERACTIVE HOLOGRAM PREVIEW */}
                <div className="py-4 rounded-2xl bg-[#0B0C10] border border-white/[0.07] flex flex-col items-center justify-center gap-3">
                  <SpecialHoloCardPreview
                    cardType={chosenCardType}
                    entityType={selectedProfile.entityType}
                    displayName={selectedProfile.displayName}
                    ign={selectedProfile.ign}
                    ovr={selectedProfile.ovr}
                    roleName={selectedProfile.roleName}
                    gameShort={selectedProfile.gameShort}
                    regionCode={selectedProfile.regionCode}
                    esportId={selectedProfile.esportId}
                    avatarUrl={selectedProfile.avatarUrl}
                    isVerified={selectedProfile.verificationStatus === "verified"}
                    customLabel={customLabel}
                    size="studio"
                  />
                  <span className="font-mono text-[10px] text-[#A8ABB6]">
                    Gerakkan kursor di atas kartu untuk menguji efek hologram 3D
                  </span>
                </div>

                {/* CHOOSE 1 OF 5 KASTA */}
                <div className="flex flex-col gap-2 text-xs">
                  <label htmlFor="special-card-type-select" className="font-semibold text-[#D5D7E0]">
                    Pilih Jenis Kartu Khusus (Kasta #1 Tertinggi hingga #5)
                  </label>
                  <select
                    id="special-card-type-select"
                    value={chosenCardType}
                    onChange={(e) => setChosenCardType(e.target.value as SpecialCardType)}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.12] text-white font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                  >
                    {ORDERED_SPECIAL_CARDS.map((card) => (
                      <option key={card.type} value={card.type}>
                        #{card.kastaRank} · {card.name} ({card.kastaLabel})
                      </option>
                    ))}
                  </select>
                  {selectedCardSpec && (
                    <p className="text-[11px] text-[#A8ABB6] leading-relaxed">
                      {selectedCardSpec.description}
                    </p>
                  )}
                </div>

                {/* OPTIONAL PRESTIGE LABEL */}
                <div className="flex flex-col gap-2 text-xs">
                  <label htmlFor="special-card-label-input" className="font-semibold text-[#D5D7E0]">
                    Label Prestise Khusus (Opsional · Maks. 48 Karakter)
                  </label>
                  <input
                    id="special-card-label-input"
                    type="text"
                    maxLength={48}
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder={selectedCardSpec?.defaultSubLabel || "Contoh: OFFICIAL PARTNER"}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.12] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {LABEL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCustomLabel(preset)}
                        className="px-2 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.14] text-[10px] font-mono text-[#D5D7E0] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ACTIONS */}
                <div className="flex flex-col gap-2.5 pt-2 border-t border-white/[0.08]">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleGrantCard}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {saving
                        ? "Menerbitkan Kartu Khusus..."
                        : `Berikan Kartu ${selectedCardSpec?.name || "Khusus"} ke ${
                            selectedProfile.ign || selectedProfile.displayName
                          }`}
                    </span>
                  </button>

                  {selectedProfile.specialCardType && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleRevokeCard}
                      className="w-full min-h-[40px] px-4 rounded-xl bg-white/[0.06] hover:bg-rose-500/15 border border-white/[0.1] hover:border-rose-500/40 text-xs font-bold text-[#D5D7E0] hover:text-rose-200 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cabut ke Kartu Standar</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
