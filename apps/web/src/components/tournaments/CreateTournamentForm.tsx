"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trophy,
  Plus,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Calendar,
  SlidersHorizontal,
  Users,
  Award,
  FileText,
  ArrowLeft,
} from "lucide-react";
import { OFFICIAL_GAMES } from "@/data/games";
import { REGIONS_DETAIL } from "@/data/regions";
import {
  TOURNAMENT_TIER_CONFIG,
  type SeriesFormat,
  type TournamentEntryType,
  type TournamentFormat,
  type TournamentMode,
  type TournamentTier,
} from "@esport-sumbar/domain";
import { createTournamentAction } from "@/app/actions/tournaments";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import type { CustomRegistrationField, PrizeDistributionItem } from "@/lib/services/tournaments";

interface CreateTournamentFormProps {
  organizerProfiles: ManagedProfileSummary[];
  initialOrgId?: string;
}

export function CreateTournamentForm({
  organizerProfiles,
  initialOrgId,
}: CreateTournamentFormProps) {
  const router = useRouter();
  const [organizerProfileId, setOrganizerProfileId] = useState(
    initialOrgId && organizerProfiles.some((o) => o.id === initialOrgId)
      ? initialOrgId
      : organizerProfiles[0]?.id || ""
  );

  // 1. Identitas & Media
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [gameId, setGameId] = useState(OFFICIAL_GAMES[0]?.id || "mlbb");
  const [mode, setMode] = useState<TournamentMode>("online");
  const [regionId, setRegionId] = useState("reg-pdg");
  const [venueName, setVenueName] = useState("");

  // 2. Klasifikasi Kompetisi & Rating
  const selectedOrg = organizerProfiles.find((o) => o.id === organizerProfileId);
  const isVerifiedEo = selectedOrg?.verificationStatus === "verified";

  const [tier, setTier] = useState<TournamentTier>(
    isVerifiedEo ? "tier_4_community" : "unrated"
  );
  const [entryType, setEntryType] = useState<TournamentEntryType>("team");
  const [format, setFormat] = useState<TournamentFormat>("single_elimination");
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>("bo3");
  const [maxParticipants, setMaxParticipants] = useState(16);
  const [minRosterSize, setMinRosterSize] = useState(5);
  const [maxRosterSize, setMaxRosterSize] = useState(5);
  const [maxSubs, setMaxSubs] = useState(2);
  const [allowCoachSlot, setAllowCoachSlot] = useState(true);

  // 3. Syarat Kelayakan
  const [requireVerifiedAccount, setRequireVerifiedAccount] = useState(false);
  const [regionRestrictionId, setRegionRestrictionId] = useState("");
  const [minOvr, setMinOvr] = useState("");
  const [maxOvr, setMaxOvr] = useState("");
  const [ageCategory, setAgeCategory] = useState("open");

  // 4. Jadwal, Biaya & Hadiah
  const defaultStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
  const [startAt, setStartAt] = useState(defaultStart);
  const [registrationCloseAt, setRegistrationCloseAt] = useState("");
  const [entryFeeIdr, setEntryFeeIdr] = useState(0);
  const [prizePoolIdr, setPrizePoolIdr] = useState(0);
  const [prizeDistribution, setPrizeDistribution] = useState<PrizeDistributionItem[]>([
    { label: "Juara 1", amountIdr: 0 },
    { label: "Juara 2", amountIdr: 0 },
    { label: "Juara 3", amountIdr: 0 },
  ]);

  // 5. Regulasi & Form Kustom
  const [rulesMarkdown, setRulesMarkdown] = useState("");
  const [contactLink, setContactLink] = useState("");
  const [customFields, setCustomFields] = useState<CustomRegistrationField[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const addCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      {
        id: `cf_${Date.now()}`,
        label: "",
        type: "text",
        required: true,
        placeholder: "",
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await createTournamentAction({
        organizerProfileId,
        title,
        description,
        bannerUrl: bannerUrl || undefined,
        gameId,
        regionId: regionId || null,
        venueName: venueName || undefined,
        mode,
        tier: isVerifiedEo ? tier : "unrated",
        entryType,
        format,
        seriesFormat,
        maxParticipants,
        minRosterSize,
        maxRosterSize,
        maxSubs,
        allowCoachSlot,
        requireVerifiedAccount,
        regionRestrictionId: regionRestrictionId || null,
        minOvr: minOvr ? Number(minOvr) : null,
        maxOvr: maxOvr ? Number(maxOvr) : null,
        ageCategory,
        entryFeeIdr,
        prizePoolIdr,
        prizeDistribution: prizeDistribution.filter((p) => p.label.trim()),
        registrationCloseAt: registrationCloseAt
          ? new Date(registrationCloseAt).toISOString()
          : null,
        startAt: new Date(startAt).toISOString(),
        rulesMarkdown,
        contactLink,
        customFields: customFields.filter((f) => f.label.trim()),
      });

      if (!res.success || !res.tournamentId) {
        setErrorMsg(res.error || "Gagal menerbitkan turnamen.");
        return;
      }

      router.push(`/me/organizer/tournaments/${res.tournamentId}`);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || "Terjadi kesalahan jaringan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/me/organizer"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#94A3B8] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Workspace EO</span>
        </Link>
      </div>

      {/* SECTION 1: IDENTITAS EO & TURNAMEN */}
      <section className="p-6 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Trophy className="w-5 h-5 text-[#F7D774]" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            1. Identitas Event &amp; Penyelenggara
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Profil Event Organizer (EO) *
            </label>
            <select
              value={organizerProfileId}
              onChange={(e) => setOrganizerProfileId(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              {organizerProfiles.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.displayName} ({org.verificationStatus === "verified" ? "EO Terverifikasi" : "EO Terdaftar"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Cabang Game *
            </label>
            <select
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              {OFFICIAL_GAMES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
            Nama / Judul Turnamen *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="mis. Sumbar MLBB Masters Season 1 - Padang Qualifier"
            className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-sm text-white placeholder-[#64748B] outline-none focus:border-[#F7D774]"
          />
        </div>

        <div>
          <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
            Deskripsi Singkat Turnamen
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Jelaskan konsep turnamen, agenda pertandingan, dan target peserta..."
            className="w-full p-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#F7D774]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Mode Pelaksanaan *
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TournamentMode)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              <option value="online">Online</option>
              <option value="offline">Offline (LAN / Venue)</option>
              <option value="hybrid">Hybrid (Online + LAN Final)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Wilayah Penyelenggara
            </label>
            <select
              value={regionId}
              onChange={(e) => setRegionId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              <option value="">Lintas Wilayah / Seluruh Sumbar</option>
              {REGIONS_DETAIL.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Nama Venue / Platform
            </label>
            <input
              type="text"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="mis. Gor Agus Salim / Discord"
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#F7D774]"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
            URL Poster / Banner Turnamen (Opsional)
          </label>
          <input
            type="url"
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            placeholder="https://..."
            className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#F7D774]"
          />
        </div>
      </section>

      {/* SECTION 2: KLASIFIKASI KOMPETISI & BOBOT RATING */}
      <section className="p-6 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <SlidersHorizontal className="w-5 h-5 text-[#FF4D79]" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            2. Klasifikasi Kompetisi &amp; Bobot Rating ESBR
          </h2>
        </div>

        {!isVerifiedEo && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Profil EO Anda saat ini berstatus <strong>Terdaftar (Belum Terverifikasi Emas)</strong>.
              Anda tetap dapat langsung membuat dan menjalankan turnamen lengkap sebagai{" "}
              <strong>Open / Non-Rated Event</strong>. Ajukan verifikasi EO untuk mengaktifkan
              perhitungan Rating OVR Resmi (Tier 1-4).
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Tier / Kelas Turnamen *
            </label>
            <select
              value={isVerifiedEo ? tier : "unrated"}
              onChange={(e) => setTier(e.target.value as TournamentTier)}
              disabled={!isVerifiedEo}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774] disabled:opacity-60"
            >
              {Object.values(TOURNAMENT_TIER_CONFIG).map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label} ({spec.tierWeight}x Rating)
                  {spec.requiresAdminApproval ? " - Butuh Pengesahan Admin" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Tipe Peserta *
            </label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as TournamentEntryType)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              <option value="team">Tim / Squad (Pendaftaran Profil Tim + Roster)</option>
              <option value="solo">Solo / Individu (Pendaftaran Profil Atlet)</option>
              <option value="duo">Duo (2 Pemain)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Format Bagan / Sistem *
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as TournamentFormat)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              <option value="single_elimination">Single Elimination (Gugur Tunggal)</option>
              <option value="double_elimination">Double Elimination (Upper/Lower)</option>
              <option value="group_playoff">Group Stage + Playoff</option>
              <option value="round_robin">Liga / Round Robin</option>
              <option value="swiss">Swiss System</option>
              <option value="battle_royale_points">Battle Royale Points (Lobby)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Format Seri Pertandingan *
            </label>
            <select
              value={seriesFormat}
              onChange={(e) => setSeriesFormat(e.target.value as SeriesFormat)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white outline-none focus:border-[#F7D774]"
            >
              <option value="bo1">Best of 1 (BO1)</option>
              <option value="bo3">Best of 3 (BO3)</option>
              <option value="bo5">Best of 5 (BO5)</option>
              <option value="bo7">Best of 7 (BO7)</option>
              <option value="multi_lobby">Multi-Lobby (Battle Royale)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Maksimum Kuota Slot *
            </label>
            <input
              type="number"
              min={2}
              max={512}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono outline-none focus:border-[#F7D774]"
            />
          </div>
        </div>

        {entryType !== "solo" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
            <div>
              <label className="text-[11px] font-mono text-[#94A3B8] block mb-1">
                Min Pemain Inti
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={minRosterSize}
                onChange={(e) => setMinRosterSize(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-[#94A3B8] block mb-1">
                Maks Pemain Inti
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={maxRosterSize}
                onChange={(e) => setMaxRosterSize(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-[#94A3B8] block mb-1">
                Maks Cadangan
              </label>
              <input
                type="number"
                min={0}
                max={5}
                value={maxSubs}
                onChange={(e) => setMaxSubs(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer self-end h-10 px-3 rounded-xl bg-[#070A16] border border-white/12">
              <input
                type="checkbox"
                checked={allowCoachSlot}
                onChange={(e) => setAllowCoachSlot(e.target.checked)}
                className="accent-[#D91147]"
              />
              <span>Slot Pelatih</span>
            </label>
          </div>
        )}
      </section>

      {/* SECTION 3: SYARAT KELAYAKAN PESERTA */}
      <section className="p-6 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Users className="w-5 h-5 text-[#38BDF8]" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            3. Klasifikasi Syarat &amp; Kelayakan Peserta
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Kategori Peserta
            </label>
            <select
              value={ageCategory}
              onChange={(e) => setAgeCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
            >
              <option value="open">Umum / Open</option>
              <option value="pelajar_sma">Pelajar SMP/SMA/SMK</option>
              <option value="mahasiswa">Mahasiswa / Kampus</option>
              <option value="ladies">Ladies Division</option>
              <option value="u18">Usia Di Bawah 18 Tahun</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Batas Domisili Wilayah
            </label>
            <select
              value={regionRestrictionId}
              onChange={(e) => setRegionRestrictionId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
            >
              <option value="">Terbuka (Semua Wilayah)</option>
              {REGIONS_DETAIL.map((r) => (
                <option key={r.id} value={r.id}>
                  Khusus {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Min OVR (Opsional)
            </label>
            <input
              type="number"
              min={40}
              max={99}
              value={minOvr}
              onChange={(e) => setMinOvr(e.target.value)}
              placeholder="Bebas"
              className="w-full h-11 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Maks OVR (mis. Rookie Cup)
            </label>
            <input
              type="number"
              min={40}
              max={99}
              value={maxOvr}
              onChange={(e) => setMaxOvr(e.target.value)}
              placeholder="Bebas"
              className="w-full h-11 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#CBD5E1] cursor-pointer p-3.5 rounded-xl bg-[#070A16] border border-white/10">
          <input
            type="checkbox"
            checked={requireVerifiedAccount}
            onChange={(e) => setRequireVerifiedAccount(e.target.checked)}
            className="w-4 h-4 accent-[#D91147]"
          />
          <span>
            <strong className="text-white">Wajib Terverifikasi Emas ESPORT SUMBAR:</strong> Hanya
            profil dengan lencana verifikasi resmi yang diizinkan mendaftar.
          </span>
        </label>
      </section>

      {/* SECTION 4: JADWAL, BIAYA & HADIAH */}
      <section className="p-6 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Calendar className="w-5 h-5 text-[#2BB673]" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            4. Jadwal, Biaya Pendaftaran &amp; Prize Pool
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Waktu Mulai Turnamen *
            </label>
            <input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Batas Tutup Pendaftaran (Opsional)
            </label>
            <input
              type="datetime-local"
              value={registrationCloseAt}
              onChange={(e) => setRegistrationCloseAt(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Biaya Pendaftaran (Rp, 0 = Gratis)
            </label>
            <input
              type="number"
              min={0}
              step={5000}
              value={entryFeeIdr}
              onChange={(e) => setEntryFeeIdr(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
              Total Prize Pool (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={prizePoolIdr}
              onChange={(e) => setPrizePoolIdr(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {prizeDistribution.map((item, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-[#070A16] border border-white/10">
              <span className="text-[11px] font-mono text-[#F7D774] block mb-1">{item.label}</span>
              <input
                type="number"
                min={0}
                step={50000}
                value={item.amountIdr}
                onChange={(e) => {
                  const next = [...prizeDistribution];
                  next[idx] = { ...item, amountIdr: Number(e.target.value) };
                  setPrizeDistribution(next);
                }}
                placeholder="Nominal Rp"
                className="w-full h-9 px-2.5 rounded-lg bg-[#11152A] border border-white/10 text-xs text-white font-mono"
              />
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: REGULASI & FORM PENDAFTARAN KUSTOM EO */}
      <section className="p-6 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <FileText className="w-5 h-5 text-[#F7D774]" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            5. Regulasi &amp; Pertanyaan Kustom Pendaftaran
          </h2>
        </div>

        <div>
          <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
            Tautan Grup Koordinasi (WhatsApp / Discord Panitia)
          </label>
          <input
            type="url"
            value={contactLink}
            onChange={(e) => setContactLink(e.target.value)}
            placeholder="https://chat.whatsapp.com/... atau https://discord.gg/..."
            className="w-full h-11 px-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
          />
        </div>

        <div>
          <label className="text-xs font-mono uppercase text-[#94A3B8] block mb-1.5">
            Ringkasan Peraturan &amp; Teknis Pertandingan
          </label>
          <textarea
            value={rulesMarkdown}
            onChange={(e) => setRulesMarkdown(e.target.value)}
            rows={4}
            placeholder="1. Mode Custom Draft Pick / Tournament Lobby.&#10;2. Toleransi keterlambatan maksimal 10 menit.&#10;3. Keputusan wasit & panitia EO bersifat mutlak."
            className="w-full p-3.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white placeholder-[#64748B]"
          />
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-white block">
                Kolom Form Pendaftaran Tambahan (Opsional)
              </span>
              <span className="text-[11px] text-[#94A3B8]">
                Misal: Bukti Transfer Registrasi, ID Discord Kapten, atau Nomor WA Cadangan.
              </span>
            </div>
            <button
              type="button"
              onClick={addCustomField}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kolom</span>
            </button>
          </div>

          {customFields.map((field, idx) => (
            <div
              key={field.id}
              className="p-3 rounded-xl bg-[#070A16] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
            >
              <input
                type="text"
                value={field.label}
                onChange={(e) => {
                  const next = [...customFields];
                  next[idx] = { ...field, label: e.target.value };
                  setCustomFields(next);
                }}
                placeholder="Label pertanyaan (mis. Link Bukti Transfer)"
                className="sm:col-span-6 h-9 px-3 rounded-lg bg-[#11152A] border border-white/10 text-xs text-white"
              />
              <select
                value={field.type}
                onChange={(e) => {
                  const next = [...customFields];
                  next[idx] = { ...field, type: e.target.value as any };
                  setCustomFields(next);
                }}
                className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-[#11152A] border border-white/10 text-xs text-white"
              >
                <option value="text">Teks Singkat</option>
                <option value="url">Tautan / URL</option>
              </select>
              <label className="sm:col-span-2 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => {
                    const next = [...customFields];
                    next[idx] = { ...field, required: e.target.checked };
                    setCustomFields(next);
                  }}
                  className="accent-[#D91147]"
                />
                Wajib
              </label>
              <button
                type="button"
                onClick={() => setCustomFields((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Hapus kolom"
                className="sm:col-span-1 h-9 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <Link
          href="/me/organizer"
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white/[0.05] border border-white/15 text-xs font-bold text-[#CBD5E1] inline-flex items-center"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[46px] px-7 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(217,17,71,0.35)] cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menerbitkan Turnamen...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              <span>Terbitkan Turnamen Sekarang</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
