"use client";

import React, { useState } from "react";
import type { EntityType } from "@/lib/supabase/database.types";
import { OFFICIAL_GAMES } from "@/data/games";
import type { GameInfo } from "@/hooks/useActiveGames";
import {
  Lock,
  Globe,
  MapPin,
  Check,
  Crosshair,
  ShieldAlert,
  Info,
} from "lucide-react";

const FALLBACK_ROLES = [
  "Captain / IGL",
  "Carry / Striker",
  "Support / Flex",
  "All-Rounder",
];

const FALLBACK_RANKS = ["Rookie", "Intermediate", "Pro / Top Tier"];

interface DynamicEntityFieldsProps {
  entityType: EntityType;
  attributes: Record<string, any>;
  onChange: (key: string, value: any) => void;
  bio: string;
  onBioChange: (bio: string) => void;
  games?: GameInfo[];
  tone?: "light" | "dark";
}

const VENUE_FACILITIES_OPTIONS = [
  { id: "pc_high_end", label: "PC High-End / RTX" },
  { id: "console", label: "PlayStation 5 / Nintendo" },
  { id: "ac", label: "Ruangan Ber-AC" },
  { id: "dedicated_fiber", label: "Dedicated Fiber 100+ Mbps" },
  { id: "canteen", label: "Kantin / Kafe Gaming" },
  { id: "tournament_stage", label: "Panggung Turnamen" },
  { id: "streaming_room", label: "Ruang Live Streaming" },
  { id: "smoker_area", label: "Area Khusus Merokok" },
];

function FieldBadge({
  required,
  visibility,
  isLight,
}: {
  required: boolean;
  visibility: "PB" | "P";
  isLight: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span
        className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
          required
            ? isLight
              ? "bg-[#D91147]/10 text-[#B80D3B] border-[#D91147]/25"
              : "bg-[#D91147]/15 text-[#FF6B8B] border-[#D91147]/35"
            : isLight
            ? "bg-[#111216]/5 text-[#4E5260] border-[#111216]/14"
            : "bg-white/[0.06] text-[#A8ABB6] border-white/12"
        }`}
      >
        {required ? "WAJIB" : "OPSIONAL"}
      </span>
      <span
        className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono border ${
          visibility === "P"
            ? isLight
              ? "bg-[#D8A93A]/15 text-[#8A6208] border-[#8A6208]/30"
              : "bg-[#D8A93A]/15 text-[#D8A93A] border-[#D8A93A]/35"
            : isLight
            ? "bg-[#2BB673]/12 text-[#116B42] border-[#2BB673]/30"
            : "bg-[#2BB673]/15 text-[#34D399] border-[#2BB673]/35"
        }`}
        title={
          visibility === "P"
            ? "Privat: Hanya untuk Anda dan Admin Platform"
            : "Publik: Tampil pada kartu dan profil"
        }
      >
        {visibility === "P" ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
        <span>{visibility === "P" ? "PRIVAT" : "PUBLIK"}</span>
      </span>
    </div>
  );
}

export function DynamicEntityFields({
  entityType,
  attributes,
  onChange,
  bio,
  onBioChange,
  games,
  tone = "dark",
}: DynamicEntityFieldsProps) {
  const [gpsLoading, setGpsLoading] = useState(false);
  const isLight = tone === "light";
  const liveGames = games && games.length > 0 ? games : OFFICIAL_GAMES;
  const defaultGame = liveGames[0] || OFFICIAL_GAMES[0];

  const labelCls = isLight
    ? "text-[11px] font-mono font-semibold uppercase tracking-wider text-[#4E5260]"
    : "text-[11px] font-mono font-semibold uppercase tracking-wider text-[#A8ABB6]";

  const inputCls = isLight
    ? "w-full h-11 bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] rounded-lg px-3.5 text-xs text-[#111216] placeholder:text-[#666A78] outline-none transition-colors"
    : "w-full h-11 bg-[#13151C] border border-white/14 focus:border-[#D91147] rounded-lg px-3.5 text-xs text-[#F7F6F2] placeholder:text-[#8B8F9C] outline-none transition-colors";

  const selectCls = `${inputCls} cursor-pointer`;
  const optionCls = isLight ? "bg-[#FAF9F5] text-[#111216]" : "bg-[#13151C] text-[#F7F6F2]";

  const stripBoxCls = isLight
    ? "py-3.5 px-4 border-y border-[#111216]/14 bg-[#FAF9F5]/80"
    : "py-3.5 px-4 border-y border-white/12 bg-[#13151C]";

  const infoCalloutCls = isLight
    ? "p-3.5 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex items-start gap-2.5 text-xs text-[#4E5260]"
    : "p-3.5 border-l-4 border-[#D8A93A] bg-[#13151C] flex items-start gap-2.5 text-xs text-[#A8ABB6]";

  const toggleFacility = (facilityId: string) => {
    const currentFacilities = (attributes.facilities as string[]) || [];
    if (currentFacilities.includes(facilityId)) {
      onChange(
        "facilities",
        currentFacilities.filter((f) => f !== facilityId)
      );
    } else {
      onChange("facilities", [...currentFacilities, facilityId]);
    }
  };

  const toggleGameSpecialization = (gameId: string) => {
    const current = (attributes.game_specialization as string[]) || [];
    if (current.includes(gameId)) {
      onChange(
        "game_specialization",
        current.filter((g) => g !== gameId)
      );
    } else {
      onChange("game_specialization", [...current, gameId]);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation tidak didukung oleh browser Anda.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        onChange("coordinates", {
          lat: parseFloat(pos.coords.latitude.toFixed(6)),
          lng: parseFloat(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setGpsLoading(false);
        alert("Gagal membaca titik lokasi GPS. Silakan masukkan koordinat secara manual.");
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      {/* ==================================================================== */}
      {/* 1. ATRIBUT ATLET (PLAYER)                                            */}
      {/* ==================================================================== */}
      {entityType === "player" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Lengkap (Identitas)</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.full_name || ""}
                onChange={(e) => onChange("full_name", e.target.value)}
                placeholder="mis. Fikri Alamsyah Putra"
                maxLength={100}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>In-Game Name (IGN)</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.ign || ""}
                onChange={(e) => onChange("ign", e.target.value)}
                placeholder="mis. HARIMAU_AIM"
                maxLength={50}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Game Utama</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.game_id || defaultGame.id}
                onChange={(e) => {
                  const newGameId = e.target.value;
                  onChange("game_id", newGameId);
                  const targetGame = liveGames.find((g) => g.id === newGameId);
                  const nextRoles =
                    targetGame?.roles && targetGame.roles.length > 0
                      ? targetGame.roles
                      : FALLBACK_ROLES;
                  const nextRanks =
                    targetGame?.ranks && targetGame.ranks.length > 0
                      ? targetGame.ranks
                      : FALLBACK_RANKS;
                  onChange("role", nextRoles[0]);
                  onChange("current_rank", nextRanks[0]);
                }}
                className={selectCls}
              >
                {liveGames.map((game) => (
                  <option key={game.id} value={game.id} className={optionCls}>
                    {game.name} ({game.shortName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Role / Posisi</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              {(() => {
                const curGame =
                  liveGames.find((g) => g.id === (attributes.game_id || defaultGame.id)) ||
                  defaultGame;
                const availableRoles =
                  curGame.roles && curGame.roles.length > 0 ? curGame.roles : FALLBACK_ROLES;
                return (
                  <select
                    value={attributes.role || availableRoles[0] || ""}
                    onChange={(e) => onChange("role", e.target.value)}
                    className={selectCls}
                  >
                    {availableRoles.map((r) => (
                      <option key={r} value={r} className={optionCls}>
                        {r}
                      </option>
                    ))}
                    <option value="Flex / Cadangan" className={optionCls}>
                      Flex / Cadangan
                    </option>
                  </select>
                );
              })()}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Tier Rank Saat Ini</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              {(() => {
                const curGame =
                  liveGames.find((g) => g.id === (attributes.game_id || defaultGame.id)) ||
                  defaultGame;
                const availableRanks =
                  curGame.ranks && curGame.ranks.length > 0 ? curGame.ranks : FALLBACK_RANKS;
                return (
                  <select
                    value={attributes.current_rank || availableRanks[0]}
                    onChange={(e) => onChange("current_rank", e.target.value)}
                    className={selectCls}
                  >
                    {availableRanks.map((rk) => (
                      <option key={rk} value={rk} className={optionCls}>
                        {rk}
                      </option>
                    ))}
                  </select>
                );
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Status Saat Ini</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.current_status || "pelajar"}
                onChange={(e) => onChange("current_status", e.target.value)}
                className={selectCls}
              >
                <option value="pelajar" className={optionCls}>
                  Pelajar (SMP/SMA/SMK)
                </option>
                <option value="mahasiswa" className={optionCls}>
                  Mahasiswa
                </option>
                <option value="bekerja" className={optionCls}>
                  Bekerja
                </option>
                <option value="lainnya" className={optionCls}>
                  Lainnya
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Perangkat Utama</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.primary_device || "mobile"}
                onChange={(e) => onChange("primary_device", e.target.value)}
                className={selectCls}
              >
                <option value="mobile" className={optionCls}>
                  Smartphone (Mobile)
                </option>
                <option value="pc" className={optionCls}>
                  Personal Computer (PC)
                </option>
                <option value="console" className={optionCls}>
                  Konsol (PlayStation / Switch)
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Tujuan Bermain</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.play_goal || "kompetitif"}
                onChange={(e) => onChange("play_goal", e.target.value)}
                className={selectCls}
              >
                <option value="kompetitif" className={optionCls}>
                  Kompetitif (Turnamen)
                </option>
                <option value="profesional" className={optionCls}>
                  Profesional (Karier Atlet)
                </option>
                <option value="santai" className={optionCls}>
                  Santai / Rekreasi
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Ketersediaan Latihan</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.training_schedule || ""}
                onChange={(e) => onChange("training_schedule", e.target.value)}
                placeholder="mis. Senin-Jumat 19:00 - 22:00 WIB"
                maxLength={60}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>ID Akun Game</label>
                <FieldBadge required={false} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.game_account_id || ""}
                onChange={(e) => onChange("game_account_id", e.target.value)}
                placeholder="mis. 123456789"
                maxLength={60}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Server Akun Game</label>
                <FieldBadge required={false} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.game_server || ""}
                onChange={(e) => onChange("game_server", e.target.value)}
                placeholder="mis. Zone 2104"
                maxLength={40}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Alamat Jalan Domisili</label>
                <FieldBadge required={false} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.address_street || ""}
                onChange={(e) => onChange("address_street", e.target.value)}
                placeholder="Nama jalan / RT / RW (privat)"
                maxLength={150}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Pengalaman Turnamen Singkat</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.tournament_experience || ""}
                onChange={(e) => onChange("tournament_experience", e.target.value)}
                placeholder="mis. Juara 2 Piala Walikota Padang 2025"
                maxLength={120}
                className={inputCls}
              />
            </div>
          </div>

          <div className={`${stripBoxCls} flex items-center justify-between gap-4`}>
            <div>
              <div className={`text-xs font-bold ${isLight ? "text-[#111216]" : "text-[#F7F6F2]"}`}>
                Status Mencari Tim (Looking For Team)
              </div>
              <div className={`text-[11px] mt-0.5 ${isLight ? "text-[#4E5260]" : "text-[#A8ABB6]"}`}>
                Tampilkan penanda LFT agar manajer tim dapat mengirim undangan roster.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange("is_looking_for_team", !attributes.is_looking_for_team)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors border cursor-pointer shrink-0 ${
                attributes.is_looking_for_team
                  ? isLight
                    ? "bg-[#116B42] border-[#116B42] text-white"
                    : "bg-[#2BB673]/20 border-[#2BB673]/50 text-[#34D399]"
                  : isLight
                  ? "bg-white border-[#111216]/20 text-[#4E5260]"
                  : "bg-white/[0.04] border-white/14 text-[#A8ABB6]"
              }`}
            >
              {attributes.is_looking_for_team ? "AKTIF" : "TIDAK"}
            </button>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 2. ATRIBUT PELATIH (COACH)                                           */}
      {/* ==================================================================== */}
      {entityType === "coach" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Lengkap Pelatih</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.full_name || ""}
                onChange={(e) => onChange("full_name", e.target.value)}
                placeholder="mis. Hendra Kurniawan"
                maxLength={100}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nomor WhatsApp Pelatih</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.whatsapp || ""}
                onChange={(e) => onChange("whatsapp", e.target.value)}
                placeholder="0812xxxxxxxx"
                maxLength={20}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Level Kepelatihan</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.coaching_level || "amatir"}
                onChange={(e) => onChange("coaching_level", e.target.value)}
                className={selectCls}
              >
                <option value="amatir" className={optionCls}>
                  Amatir / Komunitas
                </option>
                <option value="semi_pro" className={optionCls}>
                  Semi-Pro / Kualifikasi Daerah
                </option>
                <option value="pro" className={optionCls}>
                  Profesional (Tier 1-2)
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Pengalaman Melatih (Tahun)</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="number"
                min={0}
                max={40}
                value={attributes.experience_years ?? 1}
                onChange={(e) => onChange("experience_years", parseInt(e.target.value, 10))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Format Layanan</label>
                <FieldBadge required={false} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.service_format || "hybrid"}
                onChange={(e) => onChange("service_format", e.target.value)}
                className={selectCls}
              >
                <option value="hybrid" className={optionCls}>
                  Hybrid (Tatap Muka &amp; Daring)
                </option>
                <option value="tatap_muka" className={optionCls}>
                  Tatap Muka Langsung
                </option>
                <option value="daring" className={optionCls}>
                  Daring / Online VOD Review
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Tarif Indikatif</label>
                <FieldBadge required={false} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.rate_indicative || ""}
                onChange={(e) => onChange("rate_indicative", e.target.value)}
                placeholder="mis. Negosiasi per sesi turnamen (privat)"
                maxLength={80}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className={labelCls}>Spesialisasi Game yang Dilatih</label>
              <FieldBadge required={true} visibility="PB" isLight={isLight} />
            </div>
            <div className="flex flex-wrap gap-2">
              {liveGames.map((game) => {
                const isSelected = ((attributes.game_specialization as string[]) || []).includes(
                  game.id
                );
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => toggleGameSpecialization(game.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? isLight
                          ? "bg-[#111216] border-[#111216] text-[#FAF9F5] font-bold"
                          : "bg-[#D8A93A]/20 border-[#D8A93A] text-white font-bold"
                        : isLight
                        ? "bg-[#FAF9F5] border-[#111216]/18 text-[#4E5260] hover:border-[#111216]"
                        : "bg-[#13151C] border-white/14 text-[#A8ABB6] hover:text-white"
                    }`}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3 h-3 ${isLight ? "text-[#D8A93A]" : "text-[#D8A93A]"}`}
                      />
                    )}
                    <span>{game.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className={labelCls}>Filosofi Melatih (Maks. 140 Karakter)</label>
              <span className={`text-[10px] font-mono ${isLight ? "text-[#4E5260]" : "text-[#8B8F9C]"}`}>
                {(attributes.coaching_philosophy || "").length}/140
              </span>
            </div>
            <input
              type="text"
              value={attributes.coaching_philosophy || ""}
              onChange={(e) => onChange("coaching_philosophy", e.target.value.slice(0, 140))}
              placeholder="mis. Disiplin makro, ketenangan mental, dan eksekusi presisi."
              maxLength={140}
              className={inputCls}
            />
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 3. ATRIBUT TIM (TEAM)                                                */}
      {/* ==================================================================== */}
      {entityType === "team" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Singkatan / Tag Tim (2-5 Huruf)</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.team_tag || ""}
                onChange={(e) => onChange("team_tag", e.target.value.toUpperCase().slice(0, 5))}
                placeholder="mis. KNT / MRT / RRQ"
                maxLength={5}
                className={`${inputCls} font-mono uppercase`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Divisi Game Utama</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                aria-label="Divisi Game Utama"
                value={
                  attributes.game_division ||
                  (attributes.game_id
                    ? liveGames.find((g) => g.id === attributes.game_id)?.name
                    : undefined) ||
                  defaultGame.name
                }
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  const targetGame = liveGames.find(
                    (g) => g.name === selectedVal || g.id === selectedVal
                  );
                  onChange("game_division", targetGame ? targetGame.name : selectedVal);
                  if (targetGame) {
                    onChange("game_id", targetGame.id);
                  }
                }}
                className={selectCls}
              >
                {liveGames.map((game) => (
                  <option key={game.id} value={game.name} className={optionCls}>
                    {game.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Penanggung Jawab</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.manager_name || ""}
                onChange={(e) => onChange("manager_name", e.target.value)}
                placeholder="mis. Rian Alfarisyi"
                maxLength={80}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Jabatan Penanggung Jawab</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.manager_role || "Manajer Tim"}
                onChange={(e) => onChange("manager_role", e.target.value)}
                className={selectCls}
              >
                <option value="Pemilik / Owner" className={optionCls}>
                  Pemilik / Owner
                </option>
                <option value="Manajer Tim" className={optionCls}>
                  Manajer Tim
                </option>
                <option value="Kapten Tim" className={optionCls}>
                  Kapten Tim
                </option>
                <option value="Pelatih Kepala" className={optionCls}>
                  Pelatih Kepala
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>WhatsApp Penanggung Jawab</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.manager_whatsapp || ""}
                onChange={(e) => onChange("manager_whatsapp", e.target.value)}
                placeholder="0812xxxxxxxx"
                maxLength={20}
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Email Kontak Tim</label>
                <FieldBadge required={false} visibility="P" isLight={isLight} />
              </div>
              <input
                type="email"
                value={attributes.team_email || ""}
                onChange={(e) => onChange("team_email", e.target.value)}
                placeholder="kontak@tim.com"
                maxLength={100}
                className={inputCls}
              />
            </div>
          </div>

          <div className={infoCalloutCls}>
            <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isLight ? "text-[#8A6208]" : "text-[#D8A93A]"}`} />
            <span className="text-[11px] leading-relaxed">
              <strong className={isLight ? "text-[#111216]" : "text-[#F7F6F2]"}>Catatan Roster:</strong>{" "}
              Daftar atlet tim tidak diisi di sini. Roster terdaftar dibentuk setelah kartu tim terbit
              melalui undangan atau persetujuan dua arah di Pusat Ekosistem.
            </span>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 4. ATRIBUT KOMUNITAS (COMMUNITY)                                     */}
      {/* ==================================================================== */}
      {entityType === "community" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Game Fokus Utama Komunitas</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                aria-label="Game Fokus Utama Komunitas"
                value={
                  attributes.primary_game ||
                  (attributes.game_id
                    ? liveGames.find((g) => g.id === attributes.game_id)?.name
                    : undefined) ||
                  (Array.isArray(attributes.game_focus) && attributes.game_focus.length > 0
                    ? liveGames.find(
                        (g) =>
                          g.id === attributes.game_focus[0] || g.name === attributes.game_focus[0]
                      )?.name || attributes.game_focus[0]
                    : undefined) ||
                  defaultGame.name
                }
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  const targetGame = liveGames.find(
                    (g) => g.name === selectedVal || g.id === selectedVal
                  );
                  const gameName = targetGame ? targetGame.name : selectedVal;
                  const gameId = targetGame ? targetGame.id : selectedVal;
                  onChange("primary_game", gameName);
                  onChange("game_id", gameId);
                  onChange("game_focus", [gameId]);
                }}
                className={selectCls}
              >
                {liveGames.map((game) => (
                  <option key={game.id} value={game.name} className={optionCls}>
                    {game.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Cakupan Wilayah</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.coverage_area || ""}
                onChange={(e) => onChange("coverage_area", e.target.value)}
                placeholder="mis. Kota Padang & Sekitarnya"
                maxLength={80}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className={labelCls}>Frekuensi Kegiatan</label>
              <FieldBadge required={false} visibility="PB" isLight={isLight} />
            </div>
            <select
              value={attributes.activity_frequency || "bulanan"}
              onChange={(e) => onChange("activity_frequency", e.target.value)}
              className={selectCls}
            >
              <option value="mingguan" className={optionCls}>
                Mingguan (Mabar Rutin)
              </option>
              <option value="dua_mingguan" className={optionCls}>
                Dua Mingguan
              </option>
              <option value="bulanan" className={optionCls}>
                Bulanan (Turnamen Mini)
              </option>
              <option value="insidental" className={optionCls}>
                Insidental / Musiman
              </option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Ketua / Koordinator</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.manager_name || ""}
                onChange={(e) => onChange("manager_name", e.target.value)}
                placeholder="Nama Pengurus Komunitas"
                maxLength={80}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>WhatsApp Pengurus</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.manager_whatsapp || ""}
                onChange={(e) => onChange("manager_whatsapp", e.target.value)}
                placeholder="0812xxxxxxxx"
                maxLength={20}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className={labelCls}>Tautan Grup Publik (WhatsApp / Discord)</label>
              <FieldBadge required={false} visibility="PB" isLight={isLight} />
            </div>
            <input
              type="url"
              value={attributes.public_group_link || ""}
              onChange={(e) => onChange("public_group_link", e.target.value)}
              placeholder="https://chat.whatsapp.com/..."
              className={`${inputCls} font-mono`}
            />
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 5. ATRIBUT VENUE & ARENA                                             */}
      {/* ==================================================================== */}
      {entityType === "venue" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Jenis Usaha Venue</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.venue_type || "icafe"}
                onChange={(e) => onChange("venue_type", e.target.value)}
                className={selectCls}
              >
                <option value="icafe" className={optionCls}>
                  iCafe / Arena Gaming
                </option>
                <option value="warnet" className={optionCls}>
                  Warnet Standar
                </option>
                <option value="warkop_gaming" className={optionCls}>
                  Warkop / Cafe Gaming
                </option>
                <option value="arena" className={optionCls}>
                  Arena Khusus Turnamen
                </option>
                <option value="bootcamp" className={optionCls}>
                  Fasilitas Bootcamp Tim
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Kapasitas Unit (PC / Konsol)</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="number"
                min={1}
                value={attributes.capacity_units ?? 20}
                onChange={(e) => onChange("capacity_units", parseInt(e.target.value, 10))}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className={labelCls}>Alamat Usaha Lengkap</label>
              <FieldBadge required={true} visibility="PB" isLight={isLight} />
            </div>
            <input
              type="text"
              value={attributes.business_address || ""}
              onChange={(e) => onChange("business_address", e.target.value)}
              placeholder="Jl. Khatib Sulaiman No. 45"
              maxLength={200}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Kecamatan</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.kecamatan || ""}
                onChange={(e) => onChange("kecamatan", e.target.value)}
                placeholder="mis. Padang Utara"
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nagari / Kelurahan</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.nagari_kelurahan || ""}
                onChange={(e) => onChange("nagari_kelurahan", e.target.value)}
                placeholder="mis. Ulak Karang Selatan"
                className={inputCls}
              />
            </div>
          </div>

          <div className={stripBoxCls}>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div
                className={`flex items-center gap-1.5 text-xs font-bold ${
                  isLight ? "text-[#111216]" : "text-[#F7F6F2]"
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 ${isLight ? "text-[#B80D3B]" : "text-[#D8A93A]"}`} />
                <span>Titik Koordinat Peta (Esports Map)</span>
              </div>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={gpsLoading}
                className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  isLight
                    ? "bg-[#111216] text-[#FAF9F5] hover:bg-[#D91147]"
                    : "bg-[#D8A93A]/15 hover:bg-[#D8A93A]/25 text-[#D8A93A]"
                }`}
              >
                <Crosshair className={`w-3 h-3 ${gpsLoading ? "animate-spin" : ""}`} />
                <span>{gpsLoading ? "Mencari GPS..." : "Gunakan Lokasi Saya"}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
              <input
                type="number"
                step="0.000001"
                value={attributes.coordinates?.lat || -0.9471}
                onChange={(e) =>
                  onChange("coordinates", {
                    ...(attributes.coordinates || { lng: 100.3543 }),
                    lat: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="Latitude (mis. -0.9471)"
                className={inputCls}
              />
              <input
                type="number"
                step="0.000001"
                value={attributes.coordinates?.lng || 100.3543}
                onChange={(e) =>
                  onChange("coordinates", {
                    ...(attributes.coordinates || { lat: -0.9471 }),
                    lng: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="Longitude (mis. 100.3543)"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className={labelCls}>Fasilitas Venue (Centang minimal 1)</label>
              <FieldBadge required={true} visibility="PB" isLight={isLight} />
            </div>
            <div className="flex flex-wrap gap-2">
              {VENUE_FACILITIES_OPTIONS.map((f) => {
                const isSelected = ((attributes.facilities as string[]) || []).includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFacility(f.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? isLight
                          ? "bg-[#111216] border-[#111216] text-[#FAF9F5] font-bold"
                          : "bg-[#D8A93A]/20 border-[#D8A93A] text-white font-bold"
                        : isLight
                        ? "bg-[#FAF9F5] border-[#111216]/18 text-[#4E5260] hover:border-[#111216]"
                        : "bg-[#13151C] border-white/14 text-[#A8ABB6] hover:text-white"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-[#D8A93A]" />}
                    <span>{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 6. ATRIBUT KAMPUS (CAMPUS)                                           */}
      {/* ==================================================================== */}
      {entityType === "campus" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Perguruan Tinggi</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.campus_name || ""}
                onChange={(e) => onChange("campus_name", e.target.value)}
                placeholder="mis. Universitas Andalas"
                maxLength={100}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama UKM / Komunitas Esport</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.esport_club_name || ""}
                onChange={(e) => onChange("esport_club_name", e.target.value)}
                placeholder="mis. UKM Esports UNAND"
                maxLength={80}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Dosen Pembina</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.advisor_name || ""}
                onChange={(e) => onChange("advisor_name", e.target.value)}
                placeholder="Nama Pembina Kemahasiswaan"
                maxLength={80}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Ketua UKM</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.leader_name || ""}
                onChange={(e) => onChange("leader_name", e.target.value)}
                placeholder="Nama Ketua UKM Aktif"
                maxLength={80}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Divisi Game Binaan Utama</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                aria-label="Divisi Game Binaan Utama"
                value={
                  attributes.primary_game ||
                  (attributes.game_id
                    ? liveGames.find((g) => g.id === attributes.game_id)?.name
                    : undefined) ||
                  (Array.isArray(attributes.coached_games) && attributes.coached_games.length > 0
                    ? liveGames.find(
                        (g) =>
                          g.id === attributes.coached_games[0] ||
                          g.name === attributes.coached_games[0]
                      )?.name || attributes.coached_games[0]
                    : undefined) ||
                  defaultGame.name
                }
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  const targetGame = liveGames.find(
                    (g) => g.name === selectedVal || g.id === selectedVal
                  );
                  const gameName = targetGame ? targetGame.name : selectedVal;
                  const gameId = targetGame ? targetGame.id : selectedVal;
                  onChange("primary_game", gameName);
                  onChange("game_id", gameId);
                  onChange("coached_games", [gameId]);
                }}
                className={selectCls}
              >
                {liveGames.map((game) => (
                  <option key={game.id} value={game.name} className={optionCls}>
                    {game.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>WhatsApp Kontak UKM</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.official_whatsapp || ""}
                onChange={(e) => onChange("official_whatsapp", e.target.value)}
                placeholder="0812xxxxxxxx"
                maxLength={20}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 7. ATRIBUT SEKOLAH (SCHOOL)                                          */}
      {/* ==================================================================== */}
      {entityType === "school" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Sekolah</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.school_name || ""}
                onChange={(e) => onChange("school_name", e.target.value)}
                placeholder="mis. SMAN 1 Padang"
                maxLength={100}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Jenjang Pendidikan</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                value={attributes.education_level || "SMA"}
                onChange={(e) => onChange("education_level", e.target.value)}
                className={selectCls}
              >
                <option value="SMA" className={optionCls}>
                  SMA (Sekolah Menengah Atas)
                </option>
                <option value="SMK" className={optionCls}>
                  SMK (Sekolah Menengah Kejuruan)
                </option>
                <option value="MA" className={optionCls}>
                  MA (Madrasah Aliyah)
                </option>
                <option value="SMP" className={optionCls}>
                  SMP (Sekolah Menengah Pertama)
                </option>
                <option value="MTs" className={optionCls}>
                  MTs (Madrasah Tsanawiyah)
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Ekskul Esport</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.extracurricular_name || ""}
                onChange={(e) => onChange("extracurricular_name", e.target.value)}
                placeholder="mis. Smansa Esports Club"
                maxLength={80}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Game Binaan Utama Sekolah</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                aria-label="Game Binaan Utama Sekolah"
                value={
                  attributes.primary_game ||
                  (attributes.game_id
                    ? liveGames.find((g) => g.id === attributes.game_id)?.name
                    : undefined) ||
                  (Array.isArray(attributes.coached_games) && attributes.coached_games.length > 0
                    ? liveGames.find(
                        (g) =>
                          g.id === attributes.coached_games[0] ||
                          g.name === attributes.coached_games[0]
                      )?.name || attributes.coached_games[0]
                    : undefined) ||
                  defaultGame.name
                }
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  const targetGame = liveGames.find(
                    (g) => g.name === selectedVal || g.id === selectedVal
                  );
                  const gameName = targetGame ? targetGame.name : selectedVal;
                  const gameId = targetGame ? targetGame.id : selectedVal;
                  onChange("primary_game", gameName);
                  onChange("game_id", gameId);
                  onChange("coached_games", [gameId]);
                }}
                className={selectCls}
              >
                {liveGames.map((game) => (
                  <option key={game.id} value={game.name} className={optionCls}>
                    {game.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className={labelCls}>NPSN (Nomor Pokok Sekolah)</label>
              <FieldBadge required={false} visibility="PB" isLight={isLight} />
            </div>
            <input
              type="text"
              value={attributes.npsn || ""}
              onChange={(e) => onChange("npsn", e.target.value)}
              placeholder="8 digit NPSN"
              maxLength={20}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>Nama Guru Pembina</label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.advisor_name || ""}
                onChange={(e) => onChange("advisor_name", e.target.value)}
                placeholder="Nama Guru Pembina Ekskul"
                maxLength={80}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className={labelCls}>WhatsApp Guru Pembina</label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                type="text"
                value={attributes.advisor_whatsapp || ""}
                onChange={(e) => onChange("advisor_whatsapp", e.target.value)}
                placeholder="0812xxxxxxxx"
                maxLength={20}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className={infoCalloutCls}>
            <ShieldAlert
              className={`w-4 h-4 shrink-0 mt-0.5 ${isLight ? "text-[#8A6208]" : "text-[#D8A93A]"}`}
            />
            <span className="text-[11px] leading-relaxed">
              <strong className={isLight ? "text-[#111216]" : "text-[#F7F6F2]"}>
                Perlindungan Privasi Pelajar:
              </strong>{" "}
              Sesuai UU PDP No. 27/2022, data daftar siswa dan kontak pribadi siswa dilarang
              dipublikasikan.
            </span>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* 8. ATRIBUT EVENT ORGANIZER (EO) - ANTI-FRAUD STRICT V12              */}
      {/* ==================================================================== */}
      {entityType === "organizer" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-organization-type" className={labelCls}>
                  Status Legalitas / Jenis EO
                </label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                id="eo-organization-type"
                value={attributes.organization_type || "Event Organizer Independen"}
                onChange={(e) => onChange("organization_type", e.target.value)}
                className={selectCls}
              >
                <option value="Event Organizer Independen" className={optionCls}>
                  Event Organizer Independen
                </option>
                <option value="Komunitas Esport" className={optionCls}>
                  Komunitas Esport
                </option>
                <option value="UKM / Organisasi Kampus" className={optionCls}>
                  UKM / Organisasi Kampus
                </option>
                <option value="Instansi / Pemerintah / Sekolah" className={optionCls}>
                  Instansi / Pemerintah / Sekolah
                </option>
                <option value="Badan Usaha (CV / PT)" className={optionCls}>
                  Badan Usaha (CV / PT)
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-coverage-area" className={labelCls}>
                  Cakupan Wilayah Event
                </label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                id="eo-coverage-area"
                value={attributes.coverage_area || "Se-Sumatera Barat"}
                onChange={(e) => onChange("coverage_area", e.target.value)}
                className={selectCls}
              >
                <option value="Lokal Kab/Kota" className={optionCls}>
                  Lokal Kab/Kota
                </option>
                <option value="Se-Sumatera Barat" className={optionCls}>
                  Se-Sumatera Barat
                </option>
                <option value="Sumatera / Regional" className={optionCls}>
                  Sumatera / Regional
                </option>
                <option value="Nasional" className={optionCls}>
                  Nasional
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-focus-game" className={labelCls}>
                  Divisi Game Utama
                </label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                id="eo-focus-game"
                value={attributes.focus_game || "multi"}
                onChange={(e) => {
                  const nextFocus = e.target.value;
                  onChange("focus_game", nextFocus);
                  if (nextFocus && nextFocus !== "multi") {
                    onChange("game_id", nextFocus);
                  } else {
                    onChange("game_id", "");
                  }
                }}
                className={selectCls}
              >
                <option value="multi" className={optionCls}>
                  Multi-Game (Semua Cabang)
                </option>
                {liveGames.map((g) => (
                  <option key={g.id} value={g.id} className={optionCls}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-manager-role" className={labelCls}>
                  Jabatan Penanggung Jawab
                </label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <select
                id="eo-manager-role"
                value={attributes.manager_role || "Founder / Pemilik"}
                onChange={(e) => onChange("manager_role", e.target.value)}
                className={selectCls}
              >
                <option value="Founder / Pemilik" className={optionCls}>
                  Founder / Pemilik
                </option>
                <option value="Ketua Panitia" className={optionCls}>
                  Ketua Panitia
                </option>
                <option value="Project Manager" className={optionCls}>
                  Project Manager
                </option>
                <option value="Admin Operasional" className={optionCls}>
                  Admin Operasional
                </option>
                <option value="Perwakilan Instansi" className={optionCls}>
                  Perwakilan Instansi
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-manager-name" className={labelCls}>
                  Nama Lengkap Penanggung Jawab (PIC)
                </label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                id="eo-manager-name"
                type="text"
                value={attributes.manager_name || ""}
                onChange={(e) => onChange("manager_name", e.target.value)}
                placeholder="mis. Riko Pratama (minimal 3 karakter)"
                maxLength={120}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-official-contact" className={labelCls}>
                  WhatsApp Aktif Panitia Resmi
                </label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                id="eo-official-contact"
                type="tel"
                value={attributes.official_contact || ""}
                onChange={(e) => onChange("official_contact", e.target.value)}
                placeholder="0812xxxxxxxx atau +62812xxxxxxxx"
                maxLength={20}
                className={`${inputCls} font-mono`}
              />
              <p className={`text-[10px] mt-1 ${isLight ? "text-[#4E5260]" : "text-[#8B8F9C]"}`}>
                Format 08... atau +62... Disimpan privat di basis data PIC untuk verifikasi Admin.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-official-email" className={labelCls}>
                  Email Resmi EO / Panitia
                </label>
                <FieldBadge required={true} visibility="P" isLight={isLight} />
              </div>
              <input
                id="eo-official-email"
                type="email"
                value={attributes.official_email || ""}
                onChange={(e) => onChange("official_email", e.target.value)}
                placeholder="mis. panitia@eo-sumbar.id"
                maxLength={120}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="eo-portfolio-url" className={labelCls}>
                  Tautan Portofolio / Media Sosial Resmi EO
                </label>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
              <input
                id="eo-portfolio-url"
                type="text"
                value={attributes.portfolio_url || ""}
                onChange={(e) => onChange("portfolio_url", e.target.value)}
                placeholder="https://instagram.com/eo_anda atau @eo_anda"
                maxLength={255}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="eo-secretariat-address" className={labelCls}>
                Alamat Sekretariat / Basis Operasional
              </label>
              <FieldBadge required={true} visibility="P" isLight={isLight} />
            </div>
            <input
              id="eo-secretariat-address"
              type="text"
              value={attributes.secretariat_address || ""}
              onChange={(e) => onChange("secretariat_address", e.target.value)}
              placeholder="Jl. Khatib Sulaiman No. 12, Padang Utara (minimal 10 karakter)"
              maxLength={255}
              className={inputCls}
            />
            <p className={`text-[10px] mt-1 ${isLight ? "text-[#4E5260]" : "text-[#8B8F9C]"}`}>
              Hanya terlihat oleh Admin ESPORT SUMBAR untuk verifikasi domisili operasional EO.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="eo-experience-summary" className={labelCls}>
                Rekam Jejak / Rencana Penyelenggaraan Event
              </label>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-mono ${
                    (attributes.experience_summary || "").trim().length >= 20
                      ? isLight
                        ? "text-[#116B42] font-bold"
                        : "text-[#34D399] font-bold"
                      : isLight
                      ? "text-[#B80D3B]"
                      : "text-[#FF6B8B]"
                  }`}
                >
                  {(attributes.experience_summary || "").trim().length}/20+ karakter
                </span>
                <FieldBadge required={true} visibility="PB" isLight={isLight} />
              </div>
            </div>
            <textarea
              id="eo-experience-summary"
              value={attributes.experience_summary || ""}
              onChange={(e) => onChange("experience_summary", e.target.value.slice(0, 600))}
              placeholder="Tuliskan pengalaman turnamen sebelumnya (nama event, jumlah tim, tahun) atau rencana turnamen yang akan diselenggarakan di Sumatera Barat (minimal 20 karakter)..."
              rows={3}
              maxLength={600}
              className={
                isLight
                  ? "w-full bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] rounded-lg p-3 text-xs text-[#111216] placeholder:text-[#666A78] outline-none resize-none transition-colors"
                  : "w-full bg-[#13151C] border border-white/14 focus:border-[#D91147] rounded-lg p-3 text-xs text-[#F7F6F2] placeholder:text-[#8B8F9C] outline-none resize-none transition-colors"
              }
            />
          </div>

          <div className={infoCalloutCls}>
            <ShieldAlert
              className={`w-4 h-4 shrink-0 mt-0.5 ${isLight ? "text-[#8A6208]" : "text-[#D8A93A]"}`}
            />
            <span className="text-[11px] leading-relaxed">
              <strong className={isLight ? "text-[#111216]" : "text-[#F7F6F2]"}>
                Tata Kelola Anti-Penipuan Event Organizer:
              </strong>{" "}
              Pengajuan Event Organizer wajib melalui peninjauan dan persetujuan Admin ESPORT SUMBAR
              terlebih dahulu sebelum dapat menerbitkan turnamen resmi maupun terbuka.
            </span>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* BIO SINGKAT UMUM (MAKSIMAL 160 KARAKTER)                             */}
      {/* ==================================================================== */}
      <div className="mt-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className={labelCls}>Bio Singkat (Maks. 160 Karakter)</label>
          <span className={`text-[10px] font-mono ${isLight ? "text-[#4E5260]" : "text-[#8B8F9C]"}`}>
            {bio.length}/160
          </span>
        </div>
        <textarea
          value={bio}
          onChange={(e) => onBioChange(e.target.value.slice(0, 160))}
          placeholder="Tuliskan deskripsi ringkas tentang identitas atau profil ini..."
          rows={2}
          className={
            isLight
              ? "w-full bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] rounded-lg p-3 text-xs text-[#111216] placeholder:text-[#666A78] outline-none resize-none transition-colors"
              : "w-full bg-[#13151C] border border-white/14 focus:border-[#D91147] rounded-lg p-3 text-xs text-[#F7F6F2] placeholder:text-[#8B8F9C] outline-none resize-none transition-colors"
          }
        />
      </div>
    </div>
  );
}
