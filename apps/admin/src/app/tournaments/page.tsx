"use client";

import React, { useEffect, useState } from "react";
import {
  Trophy,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Plus,
  Upload,
  ExternalLink,
  Trash2,
  X,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import {
  createAdminTournamentAction,
  decideTournamentRatingApprovalAction,
  deleteAdminTournamentAction,
  getAdminTournamentStudioMetaAction,
  listAdminTournamentsAction,
  updateAdminTournamentStatusAction,
  uploadAdminTournamentBannerAction,
  type AdminTournamentRow,
  type AdminTournamentStatus,
  type AdminTournamentStudioMeta,
} from "@/app/actions/tournaments";
import {
  formatIsoToJakartaDisplay,
  formatIsoToJakartaInput,
  type SeriesFormat,
  type TournamentEntryType,
  type TournamentFormat,
  type TournamentMode,
  type TournamentTier,
} from "@esport-sumbar/domain";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/cache/client-cache";

const PUBLIC_WEB_URL =
  process.env.NEXT_PUBLIC_WEB_APP_URL || "https://esport-sumbar-v2.vercel.app";

const STATUS_LABELS: Record<AdminTournamentStatus, string> = {
  draft: "Draf",
  registration_open: "Pendaftaran Dibuka",
  registration_closed: "Pendaftaran Ditutup",
  ongoing: "Sedang Berlangsung",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

function defaultNextWeekStartWib(): string {
  const target = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  target.setMinutes(0, 0, 0);
  return formatIsoToJakartaInput(target.toISOString());
}

export default function AdminTournamentsGovernancePage() {
  const [rows, setRows] = useState<AdminTournamentRow[]>([]);
  const [meta, setMeta] = useState<AdminTournamentStudioMeta>({
    games: [],
    regions: [],
    organizers: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<"all" | "pending_admin" | "approved" | "official">(
    "all"
  );
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create & Publish Official Event Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [form, setForm] = useState(() => ({
    organizerProfileId: "official_esport_sumbar",
    title: "",
    description: "",
    bannerUrl: "",
    gameId: "mlbb",
    regionId: "reg-pdg",
    venueName: "",
    mode: "online" as TournamentMode,
    tier: "tier_2_provincial" as TournamentTier,
    entryType: "team" as TournamentEntryType,
    format: "single_elimination" as TournamentFormat,
    seriesFormat: "bo3" as SeriesFormat,
    maxParticipants: 32,
    minRosterSize: 5,
    maxRosterSize: 6,
    maxSubs: 1,
    allowCoachSlot: true,
    requireVerifiedAccount: false,
    ageCategory: "open",
    entryFeeIdr: 0,
    prizePoolIdr: 5000000,
    startAt: defaultNextWeekStartWib(),
    registrationCloseAt: "",
    rulesMarkdown: "",
    contactLink: "",
    autoApproveRating: true,
    publishStatus: "registration_open" as "registration_open" | "draft",
  }));

  const load = async (force = false) => {
    const cacheKey = "admin:tournaments:list";
    const cached = !force ? getAdminCache<AdminTournamentRow[]>(cacheKey) : null;
    if (cached) {
      setRows(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const [listRes, metaRes] = await Promise.all([
        listAdminTournamentsAction(),
        getAdminTournamentStudioMetaAction(),
      ]);
      if (listRes.success) {
        setRows(listRes.data);
        setAdminCache(cacheKey, listRes.data);
      }
      if (metaRes.success) {
        setMeta(metaRes.meta);
        if (metaRes.meta.games.length > 0) {
          setForm((prev) => ({
            ...prev,
            gameId: metaRes.meta.games.some((g) => g.id === prev.gameId)
              ? prev.gameId
              : metaRes.meta.games[0].id,
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(false);
  }, []);

  const openCreateModal = () => {
    setForm((prev) => ({
      ...prev,
      organizerProfileId: "official_esport_sumbar",
      title: "",
      description: "",
      bannerUrl: "",
      venueName: "",
      startAt: defaultNextWeekStartWib(),
      registrationCloseAt: "",
      rulesMarkdown: "",
      contactLink: "",
      autoApproveRating: true,
      publishStatus: "registration_open",
    }));
    setCreateOpen(true);
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadAdminTournamentBannerAction(fd);
    setUploadingBanner(false);
    e.target.value = "";
    if (res.success && res.url) {
      setForm((prev) => ({ ...prev, bannerUrl: res.url! }));
      setNotice({ type: "ok", text: "Poster event berhasil diunggah ke Supabase Storage." });
    } else {
      setNotice({ type: "err", text: res.error || "Gagal mengunggah poster event." });
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      const res = await createAdminTournamentAction({
        organizerProfileId: form.organizerProfileId,
        title: form.title,
        description: form.description || undefined,
        bannerUrl: form.bannerUrl || undefined,
        gameId: form.gameId,
        regionId: form.regionId || null,
        venueName: form.venueName || undefined,
        mode: form.mode,
        tier: form.tier,
        entryType: form.entryType,
        format: form.format,
        seriesFormat: form.seriesFormat,
        maxParticipants: form.maxParticipants,
        minRosterSize: form.minRosterSize,
        maxRosterSize: form.maxRosterSize,
        maxSubs: form.maxSubs,
        allowCoachSlot: form.allowCoachSlot,
        requireVerifiedAccount: form.requireVerifiedAccount,
        ageCategory: form.ageCategory,
        entryFeeIdr: form.entryFeeIdr,
        prizePoolIdr: form.prizePoolIdr,
        startAt: form.startAt,
        registrationCloseAt: form.registrationCloseAt || null,
        rulesMarkdown: form.rulesMarkdown || undefined,
        contactLink: form.contactLink || undefined,
        autoApproveRating: form.autoApproveRating,
        publishStatus: form.publishStatus,
      });

      if (res.success) {
        setCreateOpen(false);
        invalidateAdminCache("admin:tournaments:");
        invalidateAdminCache("admin:dashboard:");
        invalidateAdminCache("admin:nav:");
        setNotice({
          type: "ok",
          text:
            form.publishStatus === "registration_open"
              ? `Event resmi "${form.title}" berhasil dibuat & langsung dipublikasikan ke halaman Turnamen!`
              : `Event "${form.title}" tersimpan sebagai draf.`,
        });
        await load(true);
      } else {
        setNotice({ type: "err", text: res.error || "Gagal membuat event." });
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDecision = async (id: string, title: string, decision: "approved" | "rejected") => {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await decideTournamentRatingApprovalAction(id, decision);
      if (res.success) {
        invalidateAdminCache("admin:tournaments:");
        invalidateAdminCache("admin:dashboard:");
        invalidateAdminCache("admin:nav:");
        setNotice({
          type: "ok",
          text:
            decision === "approved"
              ? `Turnamen "${title}" berhasil disahkan sebagai Event Rated ESBR.`
              : `Pengajuan rating turnamen "${title}" ditolak (berjalan sebagai Non-Rated).`,
        });
        await load(true);
      } else {
        setNotice({ type: "err", text: res.error || "Gagal memperbarui pengesahan turnamen." });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (
    id: string,
    title: string,
    nextStatus: AdminTournamentStatus
  ) => {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await updateAdminTournamentStatusAction(id, nextStatus);
      if (res.success) {
        invalidateAdminCache("admin:tournaments:");
        setNotice({
          type: "ok",
          text: `Status "${title}" diperbarui menjadi ${STATUS_LABELS[nextStatus]}.`,
        });
        await load(true);
      } else {
        setNotice({ type: "err", text: res.error || "Gagal mengubah status turnamen." });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Hapus permanen event "${title}" beserta seluruh data terkait?`)) return;
    setBusyId(id);
    setNotice(null);
    try {
      const res = await deleteAdminTournamentAction(id);
      if (res.success) {
        invalidateAdminCache("admin:tournaments:");
        invalidateAdminCache("admin:dashboard:");
        setNotice({ type: "ok", text: `Event "${title}" berhasil dihapus.` });
        await load(true);
      } else {
        setNotice({ type: "err", text: res.error || "Gagal menghapus event." });
      }
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = rows.filter((r) => r.ratingApprovalStatus === "pending_admin").length;
  const approvedCount = rows.filter((r) => r.isRated && r.ratingApprovalStatus === "approved").length;
  const officialCount = rows.filter((r) => r.isOfficialEsportSumbar).length;

  const filteredRows = rows.filter((r) => {
    if (filterTab === "pending_admin") return r.ratingApprovalStatus === "pending_admin";
    if (filterTab === "approved") return r.isRated && r.ratingApprovalStatus === "approved";
    if (filterTab === "official") return r.isOfficialEsportSumbar;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />
      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto max-w-[1440px] w-full mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#D8A93A]/20 border border-[#D8A93A]/40 text-[#FDE68A] text-[10px] font-mono font-bold uppercase tracking-wider">
              PUBLISHER EVENT RESMI &amp; PENGESAHAN RATING ESBR
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5 mt-1.5">
              <Trophy className="w-7 h-7 text-[#D8A93A]" />
              <span>Turnamen &amp; Event Resmi</span>
            </h1>
            <p className="text-xs text-[#8B8F9C] mt-1 max-w-2xl">
              Buat dan publikasikan event resmi atas nama ESPORT SUMBAR Official atau EO terdaftar, kelola status pendaftaran, serta sahkan bobot Rating ESBR.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
            <button
              type="button"
              onClick={() => load(true)}
              disabled={loading}
              className="min-h-[42px] px-4 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/[0.09] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-[#D8A93A] ${loading ? "animate-spin" : ""}`} />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[42px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat &amp; Publish Event</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
          {[
            { id: "all" as const, label: `Semua (${rows.length})` },
            { id: "official" as const, label: `Resmi Admin (${officialCount})` },
            { id: "pending_admin" as const, label: `Menunggu Pengesahan (${pendingCount})` },
            { id: "approved" as const, label: `Disahkan Rated (${approvedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filterTab === tab.id
                  ? "bg-[#D91147] text-white"
                  : "bg-[#14161D] border border-white/[0.09] text-[#A8ABB6] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {notice && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              notice.type === "ok"
                ? "bg-[#2BB673]/12 border-[#2BB673]/35 text-[#6EE7B7]"
                : "bg-rose-500/12 border-rose-500/35 text-rose-200"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="underline font-bold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-10 rounded-2xl bg-[#14161D] border border-white/[0.09] text-center text-xs text-[#8B8F9C]">
            Memuat daftar turnamen dari Supabase...
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#14161D] border border-white/[0.09] text-center flex flex-col items-center gap-3">
            <Trophy className="w-9 h-9 text-[#D8A93A]/70" />
            <p className="text-sm font-bold text-white">
              {filterTab === "pending_admin"
                ? "Tidak ada turnamen yang menunggu pengesahan rating saat ini."
                : "Belum ada turnamen pada kategori ini."}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-1 px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat &amp; Publish Event Pertama</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredRows.map((t) => (
              <div
                key={t.id}
                className="p-5 rounded-2xl bg-[#14161D] border border-white/[0.09] flex flex-col xl:flex-row xl:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  {t.bannerUrl && (
                    <div className="hidden sm:block w-32 h-20 rounded-xl overflow-hidden bg-black/50 border border-white/10 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={t.bannerUrl}
                        alt={t.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5 text-[11px] font-mono">
                      {t.isOfficialEsportSumbar && (
                        <span className="px-2 py-0.5 rounded bg-[#D8A93A]/20 border border-[#D8A93A]/45 text-[#FDE68A] uppercase font-bold inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          RESMI ADMIN
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-[#1C1F29] text-[#D8A93A] uppercase font-bold">
                        {t.tier}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#1C1F29] text-white uppercase">
                        {t.gameId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-bold uppercase ${
                          t.ratingApprovalStatus === "approved"
                            ? "bg-[#2BB673]/20 text-[#2BB673]"
                            : t.ratingApprovalStatus === "pending_admin"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-white/10 text-[#8B8F9C]"
                        }`}
                      >
                        Rating: {t.ratingApprovalStatus}
                      </span>
                    </div>

                    <h2 className="font-heading text-xl font-bold text-white leading-snug">
                      {t.title}
                    </h2>
                    <p className="text-xs text-[#8B8F9C] mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        EO: <strong className="text-white">{t.organizerName}</strong>{" "}
                        {t.organizerVerified ? "(Terverifikasi)" : "(Belum Terverifikasi)"}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D8A93A]" />
                        {formatIsoToJakartaDisplay(t.startAt)}
                      </span>
                      <span>•</span>
                      <span>Prize Pool Rp {t.prizePoolIdr.toLocaleString("id-ID")}</span>
                      <span>•</span>
                      <span>Maks. {t.maxParticipants} Slot</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Ubah status ${t.title}`}
                    value={t.status}
                    disabled={busyId === t.id}
                    onChange={(e) =>
                      handleStatusChange(t.id, t.title, e.target.value as AdminTournamentStatus)
                    }
                    className="min-h-[38px] px-2.5 rounded-xl bg-[#1C1F29] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer"
                  >
                    {(Object.keys(STATUS_LABELS) as AdminTournamentStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>

                  {t.tier !== "unrated" && (
                    <>
                      <button
                        type="button"
                        disabled={
                          busyId === t.id || (t.isRated && t.ratingApprovalStatus === "approved")
                        }
                        onClick={() => handleDecision(t.id, t.title, "approved")}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#2BB673] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sahkan Rated</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === t.id || t.ratingApprovalStatus === "rejected"}
                        onClick={() => handleDecision(t.id, t.title, "rejected")}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Tolak Rated</span>
                      </button>
                    </>
                  )}

                  <a
                    href={`${PUBLIC_WEB_URL}/tournaments/${t.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Lihat Halaman Publik Event"
                    className="min-h-[38px] px-3 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/[0.09] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#D8A93A]" />
                    <span>Publik</span>
                  </a>

                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => handleDelete(t.id, t.title)}
                    title="Hapus Event"
                    className="min-h-[38px] px-2.5 rounded-xl bg-[#F04438]/15 hover:bg-[#F04438]/25 border border-[#F04438]/35 text-[#F87171] cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ================================================================== */}
      {/* MODAL: BUAT & PUBLISH EVENT RESMI (ADMIN PUBLISHER)                */}
      {/* ================================================================== */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#14161D] border border-white/[0.1] p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-3.5">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D8A93A]">
                  DIRECT ADMIN EVENT PUBLISHER
                </span>
                <h2 className="font-heading text-xl font-black uppercase text-white">
                  Buat &amp; Publish Event Resmi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Tutup form buat event"
                className="p-2 rounded-lg text-[#9BA3C2] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="flex flex-col gap-4 text-xs">
              {/* Organizer & Publish Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Penyelenggara (EO) *</label>
                  <select
                    value={form.organizerProfileId}
                    onChange={(e) => setForm({ ...form, organizerProfileId: e.target.value })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="official_esport_sumbar">
                      ESPORT SUMBAR Official (Resmi · Otomatis Terverifikasi)
                    </option>
                    {meta.organizers
                      .filter((o) => !o.isOfficial)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.displayName} {o.isVerified ? "(Verified)" : "(Approved EO)"}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Status Publikasi *</label>
                  <select
                    value={form.publishStatus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        publishStatus: e.target.value as "registration_open" | "draft",
                      })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="registration_open">
                      Publish &amp; Langsung Buka Pendaftaran
                    </option>
                    <option value="draft">Simpan sebagai Draf (Belum Publik)</option>
                  </select>
                </div>
              </div>

              {/* Title & Game */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Judul Turnamen / Event *</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={140}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Contoh: Piala Gubernur Sumatera Barat MLBB 2026"
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Cabang Game *</label>
                  <select
                    value={form.gameId}
                    onChange={(e) => setForm({ ...form, gameId: e.target.value })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    {meta.games.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Poster Upload */}
              <div className="p-3.5 rounded-xl bg-[#1C1F29]/70 border border-white/[0.09] flex flex-col gap-2">
                <label className="font-semibold text-[#A8ABB6]">
                  Poster / Banner Turnamen (JPEG/PNG/WebP Maks. 4 MB)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={form.bannerUrl}
                    onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                    placeholder="https://... atau unggah langsung"
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#14161D] border border-white/[0.09] text-white"
                  />
                  <label className="px-4 min-h-[40px] rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingBanner ? "Mengunggah..." : "Unggah Poster"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadBanner}
                      disabled={uploadingBanner}
                      className="hidden"
                    />
                  </label>
                </div>
                {form.bannerUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={form.bannerUrl}
                    alt="Pratinjau poster turnamen"
                    className="w-full h-32 object-cover rounded-lg border border-white/10 mt-1"
                  />
                )}
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">Deskripsi Singkat Event</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Ringkasan informasi turnamen, persyaratan utama, dan manfaat bagi peserta..."
                  className="p-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                />
              </div>

              {/* Classification Row 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Tier Rating ESBR *</label>
                  <select
                    value={form.tier}
                    onChange={(e) => setForm({ ...form, tier: e.target.value as TournamentTier })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="tier_1_national">Tier 1 · Nasional / Major</option>
                    <option value="tier_2_provincial">Tier 2 · Provinsi Sumbar</option>
                    <option value="tier_3_city">Tier 3 · Kota / Kabupaten</option>
                    <option value="tier_4_community">Tier 4 · Komunitas Rated</option>
                    <option value="unrated">Open / Non-Rated (Fun Match)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Mode Pelaksanaan</label>
                  <select
                    value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value as TournamentMode })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="online">Online</option>
                    <option value="offline">Offline (LAN / Venue)</option>
                    <option value="hybrid">Hybrid (Kualifikasi Online + Final LAN)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Wilayah Utama</label>
                  <select
                    value={form.regionId}
                    onChange={(e) => setForm({ ...form, regionId: e.target.value })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="">Seluruh Sumatera Barat</option>
                    {meta.regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Classification Row 2 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Tipe Peserta</label>
                  <select
                    value={form.entryType}
                    onChange={(e) =>
                      setForm({ ...form, entryType: e.target.value as TournamentEntryType })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="team">Tim / Squad</option>
                    <option value="solo">Solo / Individu</option>
                    <option value="duo">Duo</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Format Bagan</label>
                  <select
                    value={form.format}
                    onChange={(e) =>
                      setForm({ ...form, format: e.target.value as TournamentFormat })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="single_elimination">Single Elimination</option>
                    <option value="double_elimination">Double Elimination</option>
                    <option value="group_playoff">Group Stage + Playoff</option>
                    <option value="round_robin">Round Robin / Liga</option>
                    <option value="swiss">Swiss System</option>
                    <option value="battle_royale_points">Battle Royale Points</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Format Seri Match</label>
                  <select
                    value={form.seriesFormat}
                    onChange={(e) =>
                      setForm({ ...form, seriesFormat: e.target.value as SeriesFormat })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  >
                    <option value="bo1">Best of 1 (BO1)</option>
                    <option value="bo3">Best of 3 (BO3)</option>
                    <option value="bo5">Best of 5 (BO5)</option>
                    <option value="multi_lobby">Multi Lobby (BR)</option>
                  </select>
                </div>
              </div>

              {/* Slots, Roster, Prizes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Maks. Slot Peserta</label>
                  <input
                    type="number"
                    min={2}
                    max={512}
                    value={form.maxParticipants}
                    onChange={(e) =>
                      setForm({ ...form, maxParticipants: Number.parseInt(e.target.value, 10) || 16 })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Biaya Daftar (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={form.entryFeeIdr}
                    onChange={(e) =>
                      setForm({ ...form, entryFeeIdr: Number.parseInt(e.target.value, 10) || 0 })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Total Hadiah (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={form.prizePoolIdr}
                    onChange={(e) =>
                      setForm({ ...form, prizePoolIdr: Number.parseInt(e.target.value, 10) || 0 })
                    }
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Lokasi / Nama Venue</label>
                  <input
                    type="text"
                    value={form.venueName}
                    onChange={(e) => setForm({ ...form, venueName: e.target.value })}
                    placeholder="Opsional (mis. GOR Agus Salim)"
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
              </div>

              {/* Dates (WIB) & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Jadwal Mulai (WIB) *</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.startAt}
                    onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Tutup Pendaftaran (WIB)</label>
                  <input
                    type="datetime-local"
                    value={form.registrationCloseAt}
                    onChange={(e) => setForm({ ...form, registrationCloseAt: e.target.value })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Tautan Grup / Kontak (HTTPS)</label>
                  <input
                    type="url"
                    value={form.contactLink}
                    onChange={(e) => setForm({ ...form, contactLink: e.target.value })}
                    placeholder="https://chat.whatsapp.com/..."
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                  />
                </div>
              </div>

              {/* Rules */}
              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">Peraturan &amp; Teknis Turnamen</label>
                <textarea
                  rows={3}
                  value={form.rulesMarkdown}
                  onChange={(e) => setForm({ ...form, rulesMarkdown: e.target.value })}
                  placeholder="Tuliskan peraturan inti, jadwal technical meeting, dan ketentuan fair-play..."
                  className="p-3 rounded-xl bg-[#1C1F29] border border-white/[0.1] text-white"
                />
              </div>

              {/* Checkboxes */}
              <div className="flex flex-wrap items-center gap-5 pt-1">
                {form.tier !== "unrated" && (
                  <label className="inline-flex items-center gap-2 text-xs text-[#FDE68A] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.autoApproveRating}
                      onChange={(e) => setForm({ ...form, autoApproveRating: e.target.checked })}
                      className="rounded border-white/20"
                    />
                    <span>Langsung Sahkan sebagai Event Rated ESBR</span>
                  </label>
                )}
                <label className="inline-flex items-center gap-2 text-xs text-[#A8ABB6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.requireVerifiedAccount}
                    onChange={(e) =>
                      setForm({ ...form, requireVerifiedAccount: e.target.checked })
                    }
                    className="rounded border-white/20"
                  />
                  <span>Wajibkan Peserta Berstatus Terverifikasi</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.09]">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 text-white/80 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating || uploadingBanner}
                  className="px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {creating
                    ? "Mempublikasikan..."
                    : form.publishStatus === "registration_open"
                    ? "Publish Event Sekarang"
                    : "Simpan Draf Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
