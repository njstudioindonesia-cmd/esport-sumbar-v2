"use client";

import React, { useEffect, useRef, useState } from "react";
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
  FileText,
  ArrowLeft,
  ArrowRight,
  Upload,
  CheckCircle2,
  X,
  Lock,
  RefreshCw,
} from "lucide-react";
import { useActiveGames } from "@/hooks/useActiveGames";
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
import { uploadTournamentBannerAction } from "@/app/actions/ad-media";
import { compressImageFileForUpload } from "@/lib/media/client-image";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import type { CustomRegistrationField, PrizeDistributionItem } from "@/lib/services/tournaments";

export type OrganizerFormProfile = ManagedProfileSummary & {
  approvalStatus?: string;
};

interface CreateTournamentFormProps {
  organizerProfiles: OrganizerFormProfile[];
  initialOrgId?: string;
}

export function CreateTournamentForm({
  organizerProfiles,
  initialOrgId,
}: CreateTournamentFormProps) {
  const router = useRouter();
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const { games: activeGames } = useActiveGames();

  const [liveProfiles, setLiveProfiles] = useState<OrganizerFormProfile[]>(organizerProfiles);
  const [checkingApproval, setCheckingApproval] = useState(false);

  const defaultOrg =
    (initialOrgId && liveProfiles.find((o) => o.id === initialOrgId)) ||
    liveProfiles.find((o) => (o.approvalStatus || "approved") === "approved") ||
    liveProfiles[0];

  const [organizerProfileId, setOrganizerProfileId] = useState(defaultOrg?.id || "");

  // Live sync terhadap /api/me/profiles agar form langsung terbuka begitu Admin menyetujui EO
  const syncLiveOrganizerApproval = async () => {
    setCheckingApproval(true);
    try {
      const res = await fetch("/api/me/profiles", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      const freshOrgs = Array.isArray(json?.profiles)
        ? json.profiles.filter((p: any) => p.entityType === "organizer")
        : [];
      if (freshOrgs.length > 0) {
        setLiveProfiles((prev) =>
          prev.map((org) => {
            const matched = freshOrgs.find((f: any) => f.id === org.id);
            if (!matched) return org;
            return {
              ...org,
              approvalStatus: matched.approvalStatus || org.approvalStatus,
              verificationStatus: matched.verificationStatus || org.verificationStatus,
            };
          })
        );
      }
    } catch {
      // Non-blocking
    } finally {
      setCheckingApproval(false);
    }
  };

  useEffect(() => {
    const hasPending = liveProfiles.some((o) => (o.approvalStatus || "approved") !== "approved");
    if (hasPending) {
      syncLiveOrganizerApproval();
    }
    const onFocus = () => {
      if (document.visibilityState !== "hidden") {
        syncLiveOrganizerApproval();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1. Identitas & Media
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [bannerStatus, setBannerStatus] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [gameId, setGameId] = useState(() => activeGames[0]?.id || "game-mlbb");
  const [mode, setMode] = useState<TournamentMode>("online");

  useEffect(() => {
    if (activeGames.length > 0 && !activeGames.some((g) => g.id === gameId)) {
      setGameId(activeGames[0].id);
    }
  }, [activeGames, gameId]);
  const [regionId, setRegionId] = useState("reg-pdg");
  const [venueName, setVenueName] = useState("");

  // 2. Klasifikasi Kompetisi & Rating
  const selectedOrg = liveProfiles.find((o) => o.id === organizerProfileId);
  const isVerifiedEo = selectedOrg?.verificationStatus === "verified";
  const approvalStatus = selectedOrg?.approvalStatus || "approved";
  const isApprovedEo = approvalStatus === "approved";

  const [tier, setTier] = useState<TournamentTier>("tier_4_community");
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

  // 4. Jadwal, Biaya & Hadiah (lazy initializer agar render tetap pure untuk react-hooks/purity)
  const [startAt, setStartAt] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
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

  // Keep selected tier when EO switches so approved Open EOs can still submit Rated requests to Admin
  const handleOrganizerChange = (nextOrgId: string) => {
    setOrganizerProfileId(nextOrgId);
  };

  const handleFormatChange = (nextFormat: TournamentFormat) => {
    setFormat(nextFormat);
    if (nextFormat === "battle_royale_points") {
      setSeriesFormat("multi_lobby");
    } else if (seriesFormat === "multi_lobby") {
      setSeriesFormat("bo3");
    }
  };

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBannerStatus(null);
    if (file.size > 12 * 1024 * 1024) {
      setBannerStatus({
        type: "err",
        text: "Ukuran gambar awal melebihi batas maksimal 12 MB.",
      });
      e.target.value = "";
      return;
    }

    setIsUploadingBanner(true);
    try {
      const prepared = await compressImageFileForUpload(file, {
        maxWidth: 1440,
        maxHeight: 810,
        quality: 0.82,
        maxInputBytes: 12 * 1024 * 1024,
      });

      const fd = new FormData();
      fd.append("file", prepared);
      if (organizerProfileId) {
        fd.append("organizerProfileId", organizerProfileId);
      }

      const res = await uploadTournamentBannerAction(fd);
      if (!res.success || !res.url) {
        setBannerStatus({
          type: "err",
          text: res.error || "Gagal mengunggah poster turnamen.",
        });
        return;
      }

      setBannerUrl(res.url);
      setBannerStatus({
        type: "ok",
        text: "Poster turnamen berhasil diunggah dan siap dipublikasikan.",
      });
    } catch (err: any) {
      setBannerStatus({
        type: "err",
        text: err?.message || "Terjadi kendala saat mengunggah poster.",
      });
    } finally {
      setIsUploadingBanner(false);
      e.target.value = "";
    }
  };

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

    if (!isApprovedEo) {
      setErrorMsg(
        "Profil Event Organizer Anda sedang menunggu persetujuan Admin ESPORT SUMBAR sebelum dapat membuat turnamen."
      );
      return;
    }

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
        tier,
        entryType,
        format,
        seriesFormat,
        maxParticipants,
        minRosterSize,
        maxRosterSize: Math.max(minRosterSize, maxRosterSize),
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
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Workspace EO</span>
        </Link>
      </div>

      {isApprovedEo ? (
        <div className="p-4 rounded-2xl bg-[#0F241B] border border-[#2BB673]/40 text-xs text-[#E6F7EF] flex items-start gap-3">
          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <strong className="text-[#34D399]">
              Profil EO &ldquo;{selectedOrg?.displayName}&rdquo; Sudah Disetujui Admin &bull; Formulir Aktif
            </strong>
            <span>
              Lengkapi data di bawah lalu klik <strong>Terbitkan Turnamen Sekarang</strong>. Event
              Open langsung terbuka untuk pendaftaran, dan pengajuan Tier 1 sampai 4 Ber-Rating
              otomatis terkirim ke Admin ESPORT SUMBAR.
            </span>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <strong className="text-amber-100">
                Profil EO Terpilih Belum Disetujui Admin ESPORT SUMBAR
              </strong>
              <span>
                {approvalStatus === "pending_approval"
                  ? "Profil Event Organizer Anda sedang menunggu persetujuan Admin ESPORT SUMBAR sebelum dapat menerbitkan turnamen baru."
                  : "Profil Event Organizer ini perlu diperbaiki sesuai catatan Admin sebelum dapat menerbitkan turnamen."}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={checkingApproval}
            onClick={syncLiveOrganizerApproval}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingApproval ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{checkingApproval ? "Memeriksa..." : "Cek Status ACC"}</span>
          </button>
        </div>
      )}

      {/* SECTION 1: IDENTITAS EO & TURNAMEN */}
      <section className="p-6 rounded-2xl bg-[#0D1018] border border-white/12 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Trophy className="w-5 h-5 text-[#D8A93A]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            1. Identitas Event &amp; Penyelenggara
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tourn-eo-select"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Profil Event Organizer (EO) *
            </label>
            <select
              id="tourn-eo-select"
              value={organizerProfileId}
              onChange={(e) => handleOrganizerChange(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
            >
              {liveProfiles.map((org) => {
                const statusTag =
                  (org.approvalStatus || "approved") !== "approved"
                    ? "Menunggu Persetujuan Admin"
                    : org.verificationStatus === "verified"
                    ? "Disetujui & Terverifikasi Emas"
                    : "Disetujui (Open EO)";
                return (
                  <option key={org.id} value={org.id}>
                    {org.displayName} ({statusTag})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="tourn-game-select"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Cabang Game *
            </label>
            <select
              id="tourn-game-select"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
            >
              {activeGames.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.shortName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="tourn-title"
            className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
          >
            Nama / Judul Turnamen *
          </label>
          <input
            id="tourn-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="mis. Sumbar MLBB Masters Season 1 - Padang Qualifier"
            className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-sm text-white placeholder-[#666A78] outline-none focus:border-[#D8A93A]"
          />
        </div>

        <div>
          <label
            htmlFor="tourn-desc"
            className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
          >
            Deskripsi Singkat Turnamen
          </label>
          <textarea
            id="tourn-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Jelaskan konsep turnamen, agenda pertandingan, dan target peserta..."
            className="w-full p-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white placeholder-[#666A78] outline-none focus:border-[#D8A93A]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="tourn-mode"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Mode Pelaksanaan *
            </label>
            <select
              id="tourn-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as TournamentMode)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
            >
              <option value="online">Online</option>
              <option value="offline">Offline (LAN / Venue)</option>
              <option value="hybrid">Hybrid (Online + LAN Final)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="tourn-region"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Wilayah Penyelenggara
            </label>
            <select
              id="tourn-region"
              value={regionId}
              onChange={(e) => setRegionId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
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
            <label
              htmlFor="tourn-venue"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Nama Venue / Platform
            </label>
            <input
              id="tourn-venue"
              type="text"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="mis. Gor Agus Salim / Discord"
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white placeholder-[#666A78] outline-none focus:border-[#D8A93A]"
            />
          </div>
        </div>

        {/* DIRECT UPLOAD BANNER TURNAMEN */}
        <div className="pt-2 border-t border-white/10 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono uppercase text-[#A8ABB6] block">
                Poster / Banner Turnamen (Opsional)
              </span>
              <span className="text-[11px] text-[#8B8F9C]">
                Unggah gambar JPG, PNG, atau WebP (maksimal 4 MB, rekomendasi rasio 16:9).
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleBannerFileChange}
                className="sr-only"
                aria-label="Pilih berkas poster turnamen"
              />
              <button
                type="button"
                disabled={isUploadingBanner}
                onClick={() => bannerInputRef.current?.click()}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D8A93A] hover:bg-[#E5BE5E] disabled:opacity-60 text-[#0B0C10] text-xs font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isUploadingBanner ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Mengunggah Banner...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>Upload Banner Turnamen</span>
                  </>
                )}
              </button>
              {bannerUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setBannerUrl("");
                    setBannerStatus(null);
                  }}
                  aria-label="Hapus poster turnamen"
                  className="min-h-[42px] px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 border border-white/15 text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>

          {bannerStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                bannerStatus.type === "ok"
                  ? "bg-[#2BB673]/12 border-[#2BB673]/35 text-[#6EE7B7]"
                  : "bg-rose-500/12 border-rose-500/35 text-rose-200"
              }`}
            >
              {bannerStatus.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{bannerStatus.text}</span>
            </div>
          )}

          {bannerUrl && (
            <div className="w-full max-w-lg aspect-[16/9] rounded-xl overflow-hidden border border-white/15 bg-[#070A12]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerUrl}
                alt="Pratinjau poster turnamen"
                width={640}
                height={360}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="tourn-banner-url"
              className="text-[11px] font-mono text-[#8B8F9C] block mb-1"
            >
              Atau tempel URL HTTPS poster secara manual
            </label>
            <input
              id="tourn-banner-url"
              type="url"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#070A12] border border-white/12 text-xs text-white placeholder-[#666A78] outline-none focus:border-[#D8A93A]"
            />
          </div>
        </div>
      </section>

      {/* SECTION 2: KLASIFIKASI KOMPETISI & BOBOT RATING */}
      <section className="p-6 rounded-2xl bg-[#0D1018] border border-white/12 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <SlidersHorizontal className="w-5 h-5 text-[#FF4D79]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            2. Klasifikasi Kompetisi &amp; Bobot Rating ESBR
          </h2>
        </div>

        {!isVerifiedEo && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Profil EO terpilih berstatus <strong>Open EO (Disetujui, Belum Lencana Emas)</strong>.
                Anda tetap dapat memilih <strong>Tier 1-4 Ber-Rating</strong> dan pengajuannya akan
                langsung terkirim ke antrean <strong>Admin ESPORT SUMBAR</strong> untuk disahkan
                sebagai turnamen Rated resmi, atau pilih <strong>Unrated</strong> agar langsung aktif
                tanpa pengesahan rating.
              </span>
            </div>
            <Link
              href={`/me/verification?profile=${organizerProfileId}`}
              className="shrink-0 min-h-[38px] px-3.5 py-2 rounded-lg bg-[#D8A93A] hover:bg-[#E5BE5E] text-[#0B0C10] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Ajukan Verifikasi Emas EO</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tourn-tier"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Tier / Kelas Turnamen *
            </label>
            <select
              id="tourn-tier"
              value={tier}
              onChange={(e) => setTier(e.target.value as TournamentTier)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
            >
              {Object.values(TOURNAMENT_TIER_CONFIG).map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label} ({spec.tierWeight}x Rating)
                  {spec.id !== "unrated" && (spec.requiresAdminApproval || !isVerifiedEo)
                    ? " - Pengajuan ke Admin"
                    : ""}
                </option>
              ))}
            </select>
            {tier !== "unrated" && (!isVerifiedEo || TOURNAMENT_TIER_CONFIG[tier]?.requiresAdminApproval) && (
              <p className="mt-1.5 text-[11px] text-[#D8A93A] font-medium">
                Pengajuan bobot Rating ESBR turnamen ini akan otomatis muncul di portal Admin ESPORT SUMBAR untuk disahkan.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="tourn-entry-type"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Tipe Peserta *
            </label>
            <select
              id="tourn-entry-type"
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as TournamentEntryType)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
            >
              <option value="team">Tim / Squad (Pendaftaran Profil Tim + Roster)</option>
              <option value="solo">Solo / Individu (Pendaftaran Profil Atlet)</option>
              <option value="duo">Duo (2 Pemain)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="tourn-format"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Format Bagan / Sistem *
            </label>
            <select
              id="tourn-format"
              value={format}
              onChange={(e) => handleFormatChange(e.target.value as TournamentFormat)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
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
            <label
              htmlFor="tourn-series"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Format Seri Pertandingan *
            </label>
            <select
              id="tourn-series"
              value={seriesFormat}
              onChange={(e) => setSeriesFormat(e.target.value as SeriesFormat)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white outline-none focus:border-[#D8A93A]"
            >
              <option value="bo1">Best of 1 (BO1)</option>
              <option value="bo3">Best of 3 (BO3)</option>
              <option value="bo5">Best of 5 (BO5)</option>
              <option value="bo7">Best of 7 (BO7)</option>
              <option value="multi_lobby">Multi-Lobby (Battle Royale)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="tourn-max-part"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Maksimum Kuota Slot *
            </label>
            <input
              id="tourn-max-part"
              type="number"
              min={2}
              max={512}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono outline-none focus:border-[#D8A93A]"
            />
          </div>
        </div>

        {entryType !== "solo" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
            <div>
              <label
                htmlFor="tourn-min-roster"
                className="text-[11px] font-mono text-[#A8ABB6] block mb-1"
              >
                Min Pemain Inti
              </label>
              <input
                id="tourn-min-roster"
                type="number"
                min={1}
                max={10}
                value={minRosterSize}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setMinRosterSize(v);
                  if (maxRosterSize < v) setMaxRosterSize(v);
                }}
                className="w-full h-10 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label
                htmlFor="tourn-max-roster"
                className="text-[11px] font-mono text-[#A8ABB6] block mb-1"
              >
                Maks Pemain Inti
              </label>
              <input
                id="tourn-max-roster"
                type="number"
                min={minRosterSize}
                max={12}
                value={maxRosterSize}
                onChange={(e) => setMaxRosterSize(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label
                htmlFor="tourn-max-subs"
                className="text-[11px] font-mono text-[#A8ABB6] block mb-1"
              >
                Maks Cadangan
              </label>
              <input
                id="tourn-max-subs"
                type="number"
                min={0}
                max={5}
                value={maxSubs}
                onChange={(e) => setMaxSubs(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer self-end h-10 px-3 rounded-xl bg-[#070A12] border border-white/15">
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
      <section className="p-6 rounded-2xl bg-[#0D1018] border border-white/12 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Users className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            3. Klasifikasi Syarat &amp; Kelayakan Peserta
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="tourn-age-cat"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Kategori Peserta
            </label>
            <select
              id="tourn-age-cat"
              value={ageCategory}
              onChange={(e) => setAgeCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white"
            >
              <option value="open">Umum / Open</option>
              <option value="pelajar_sma">Pelajar SMP/SMA/SMK</option>
              <option value="mahasiswa">Mahasiswa / Kampus</option>
              <option value="ladies">Ladies Division</option>
              <option value="u18">Usia Di Bawah 18 Tahun</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="tourn-region-restrict"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Batas Domisili Wilayah
            </label>
            <select
              id="tourn-region-restrict"
              value={regionRestrictionId}
              onChange={(e) => setRegionRestrictionId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white"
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
            <label
              htmlFor="tourn-min-ovr"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Min OVR (Opsional)
            </label>
            <input
              id="tourn-min-ovr"
              type="number"
              min={40}
              max={99}
              value={minOvr}
              onChange={(e) => setMinOvr(e.target.value)}
              placeholder="Bebas"
              className="w-full h-11 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="tourn-max-ovr"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Maks OVR (mis. Rookie Cup)
            </label>
            <input
              id="tourn-max-ovr"
              type="number"
              min={40}
              max={99}
              value={maxOvr}
              onChange={(e) => setMaxOvr(e.target.value)}
              placeholder="Bebas"
              className="w-full h-11 px-3 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#CBD5E1] cursor-pointer p-3.5 rounded-xl bg-[#070A12] border border-white/12">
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
      <section className="p-6 rounded-2xl bg-[#0D1018] border border-white/12 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Calendar className="w-5 h-5 text-[#2BB673]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            4. Jadwal, Biaya Pendaftaran &amp; Prize Pool
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tourn-start"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Waktu Mulai Turnamen *
            </label>
            <input
              id="tourn-start"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white"
            />
          </div>
          <div>
            <label
              htmlFor="tourn-reg-close"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Batas Tutup Pendaftaran (Opsional)
            </label>
            <input
              id="tourn-reg-close"
              type="datetime-local"
              value={registrationCloseAt}
              onChange={(e) => setRegistrationCloseAt(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tourn-entry-fee"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Biaya Pendaftaran (Rp, 0 = Gratis)
            </label>
            <input
              id="tourn-entry-fee"
              type="number"
              min={0}
              step={5000}
              value={entryFeeIdr}
              onChange={(e) => setEntryFeeIdr(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label
              htmlFor="tourn-prize-pool"
              className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
            >
              Total Prize Pool (Rp)
            </label>
            <input
              id="tourn-prize-pool"
              type="number"
              min={0}
              step={50000}
              value={prizePoolIdr}
              onChange={(e) => setPrizePoolIdr(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {prizeDistribution.map((item, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-[#070A12] border border-white/12">
              <span className="text-[11px] font-mono text-[#D8A93A] block mb-1">{item.label}</span>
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
                className="w-full h-9 px-2.5 rounded-lg bg-[#13151C] border border-white/10 text-xs text-white font-mono"
              />
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: REGULASI & FORM PENDAFTARAN KUSTOM EO */}
      <section className="p-6 rounded-2xl bg-[#0D1018] border border-white/12 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <FileText className="w-5 h-5 text-[#D8A93A]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            5. Regulasi &amp; Pertanyaan Kustom Pendaftaran
          </h2>
        </div>

        <div>
          <label
            htmlFor="tourn-contact-link"
            className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
          >
            Tautan Grup Koordinasi (WhatsApp / Discord Panitia)
          </label>
          <input
            id="tourn-contact-link"
            type="url"
            value={contactLink}
            onChange={(e) => setContactLink(e.target.value)}
            placeholder="https://chat.whatsapp.com/... atau https://discord.gg/..."
            className="w-full h-11 px-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white"
          />
        </div>

        <div>
          <label
            htmlFor="tourn-rules"
            className="text-xs font-mono uppercase text-[#A8ABB6] block mb-1.5"
          >
            Ringkasan Peraturan &amp; Teknis Pertandingan
          </label>
          <textarea
            id="tourn-rules"
            value={rulesMarkdown}
            onChange={(e) => setRulesMarkdown(e.target.value)}
            rows={4}
            placeholder="1. Mode Custom Draft Pick / Tournament Lobby.&#10;2. Toleransi keterlambatan maksimal 10 menit.&#10;3. Keputusan wasit dan panitia EO bersifat mutlak."
            className="w-full p-3.5 rounded-xl bg-[#070A12] border border-white/15 text-xs text-white placeholder-[#666A78]"
          />
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-white block">
                Kolom Form Pendaftaran Tambahan (Opsional)
              </span>
              <span className="text-[11px] text-[#A8ABB6]">
                Misal: Bukti Transfer Registrasi, ID Discord Kapten, atau Nomor WA Cadangan.
              </span>
            </div>
            <button
              type="button"
              onClick={addCustomField}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tambah Kolom</span>
            </button>
          </div>

          {customFields.map((field, idx) => (
            <div
              key={field.id}
              className="p-3 rounded-xl bg-[#070A12] border border-white/12 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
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
                className="sm:col-span-6 h-9 px-3 rounded-lg bg-[#13151C] border border-white/10 text-xs text-white"
              />
              <select
                value={field.type}
                onChange={(e) => {
                  const next = [...customFields];
                  next[idx] = { ...field, type: e.target.value as any };
                  setCustomFields(next);
                }}
                className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-[#13151C] border border-white/10 text-xs text-white"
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
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" aria-hidden="true" />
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
          disabled={isSubmitting || !isApprovedEo || isUploadingBanner}
          className="min-h-[46px] px-7 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Menerbitkan Turnamen...</span>
            </>
          ) : !isApprovedEo ? (
            <>
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Menunggu Persetujuan Admin EO</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Terbitkan Turnamen Sekarang</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
