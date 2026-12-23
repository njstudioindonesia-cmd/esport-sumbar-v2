"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  ArrowLeft,
  Layers,
  Sparkles,
  AlertTriangle,
  Lock,
  ExternalLink,
  Clock,
  Ban,
  Trash2,
  Unlock,
  FileSpreadsheet,
  FileText,
  Loader2,
  Trophy,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { QuietSurface, StatusBadge } from "@esport-sumbar/ui";
import { formatIsoToJakartaDisplay, getSpecialCardMeta } from "@esport-sumbar/domain";
import {
  getAdminUserDetailAction,
  banAdminUserAction,
  deleteAdminUserAction,
  unblockAdminUserAction,
  exportAdminUsersDataAction,
  type AdminUserPrivateDetail,
  type AdminUserRatingDetail,
  type BanDurationPreset,
} from "@/app/actions/users";
import {
  downloadUsersExcelWorkbook,
  downloadSingleUserDossierPdf,
} from "@/lib/export-users";

interface UserDetail {
  id: string;
  email: string;
  role: string;
  status: "active" | "inactive";
  bannedReason?: string | null;
  bannedUntil?: string | null;
  bannedAt?: string | null;
  createdAt: string;
  profile?: {
    id: string;
    displayName: string;
    entityType: string;
    ign: string;
    esportId: string;
    roleName?: string | null;
    verificationStatus: string;
    verifiedBadgeNo?: string | null;
    verifiedAt?: string | null;
    approvalStatus?: string | null;
    rarityTier?: string | null;
    completenessScore?: number;
    likesCount?: number;
    followersCount?: number;
    followingCount?: number;
    specialCardType?: string | null;
    specialCardLabel?: string | null;
    regionName?: string;
    gameName?: string;
    bio?: string | null;
    slug: string;
  } | null;
  profilePrivate?: AdminUserPrivateDetail | null;
  rating?: AdminUserRatingDetail | null;
}

function buildSingleExcelFilename(user: UserDetail): string {
  const rawSlug = user.profile?.esportId || user.profile?.displayName || user.id.slice(0, 8);
  const safe = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  const stamp = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return `ESPORT_SUMBAR_Detail_Pengguna_${safe || "akun"}_${stamp}.xlsx`;
}

export function AdminUserDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<"excel" | "pdf" | null>(null);
  const [banOpen, setBanOpen] = useState(false);
  const [banDuration, setBanDuration] = useState<BanDurationPreset>("permanent");
  const [banReason, setBanReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const reloadDetail = async () => {
    if (!id) return;
    const res = await getAdminUserDetailAction(id);
    if (res.success && res.user) {
      setUser(res.user as unknown as UserDetail);
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    async function loadUser() {
      setIsLoading(true);
      try {
        await reloadDetail();
      } catch (err) {
        console.warn("Gagal memuat detail akun:", err);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    if (id) {
      loadUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleExportSingleUser = async (format: "excel" | "pdf") => {
    if (!user || exportingFormat !== null) return;
    setExportingFormat(format);
    setFeedback(null);
    try {
      const res = await exportAdminUsersDataAction({
        accountId: user.id,
        format,
      });

      if (!res.success || !res.data || res.data.rows.length === 0) {
        setFeedback({
          type: "err",
          text: res.error || "Gagal mengambil data detail pengguna untuk diekspor.",
        });
        return;
      }

      if (format === "excel") {
        await downloadUsersExcelWorkbook(res.data, buildSingleExcelFilename(user));
        setFeedback({
          type: "ok",
          text: `Berhasil mengunduh Excel Detail Pengguna (${user.profile?.displayName || user.email}).`,
        });
      } else {
        await downloadSingleUserDossierPdf(
          res.data.rows[0],
          res.data.summary.exportedAtWib
        );
        setFeedback({
          type: "ok",
          text: `Berhasil mengunduh PDF Dossier Detail Pengguna (${user.profile?.displayName || user.email}).`,
        });
      }
    } catch (err: unknown) {
      setFeedback({
        type: "err",
        text:
          err instanceof Error
            ? `Gagal mengekspor ${format.toUpperCase()}: ${err.message}`
            : `Terjadi kesalahan saat mengekspor detail ${format.toUpperCase()}.`,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleBan = async () => {
    if (!user || banReason.trim().length < 4) return;
    setBusyAction(true);
    setFeedback(null);
    const res = await banAdminUserAction(user.id, {
      duration: banDuration,
      reason: banReason,
    });
    setBusyAction(false);
    if (res.success) {
      setBanOpen(false);
      setBanReason("");
      setFeedback({ type: "ok", text: res.message });
      await reloadDetail();
    } else {
      setFeedback({ type: "err", text: res.message });
    }
  };

  const handleUnban = async () => {
    if (!user) return;
    setBusyAction(true);
    setFeedback(null);
    const res = await unblockAdminUserAction(user.id, "restore");
    setBusyAction(false);
    if (res.success) {
      setFeedback({ type: "ok", text: res.message });
      await reloadDetail();
    } else {
      setFeedback({ type: "err", text: res.message });
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    if (
      !confirm(
        `Hapus permanen akun ${user.email}? Profil akan dihapus dan email akan dibebaskan (tidak terblokir) agar bisa mendaftar ulang.`
      )
    ) {
      return;
    }
    setBusyAction(true);
    const res = await deleteAdminUserAction(user.id);
    setBusyAction(false);
    if (res.success) {
      router.replace("/users");
    } else {
      setFeedback({ type: "err", text: res.message });
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 md:p-10 flex flex-col gap-6 overflow-y-auto max-w-[1280px] w-full mx-auto">
        {/* Top Action Header Bar */}
        <div className="mb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/users"
              className="inline-flex items-center gap-2 text-xs font-semibold text-white/70 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Kembali ke Direktori Pengguna</span>
            </Link>
            <span className="text-xs px-2.5 py-1 rounded bg-[#14161D] text-white/70 font-mono border border-white/[0.08]">
              ID: {id.slice(0, 12)}...
            </span>
          </div>

          {user && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExportSingleUser("excel")}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 hover:text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {exportingFormat === "excel" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{exportingFormat === "excel" ? "Menyiapkan..." : "Export Excel Detail"}</span>
              </button>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExportSingleUser("pdf")}
                className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#D91147]/20 to-[#D8A93A]/20 hover:from-[#D91147]/30 hover:to-[#D8A93A]/30 border border-[#D8A93A]/45 text-[#F6D776] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A93A]"
              >
                {exportingFormat === "pdf" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{exportingFormat === "pdf" ? "Menyiapkan..." : "Export PDF Detail"}</span>
              </button>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Clock className="w-8 h-8 animate-spin mx-auto mb-3 text-pink-500" />
            <p>Memuat profil pengguna...</p>
          </div>
        ) : !user ? (
          <div className="p-8 bg-slate-900/50 rounded-2xl border border-white/10 text-center text-slate-400">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-amber-400" />
            <p>Data akun tidak ditemukan.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Account Info */}
            <QuietSurface radius="2xl" elevation="raised" className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#D91147] to-[#D8A93A] flex items-center justify-center text-white shadow-lg shadow-rose-900/20 shrink-0">
                    <User className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-xl font-bold text-white break-all">{user.email}</h1>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        Peran: {user.role === "platform_admin" || user.role === "admin" ? "Admin" : "Pengguna"}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          user.status === "active"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        }`}
                      >
                        {user.status === "active" ? "Aktif" : "Banned / Nonaktif"}
                      </span>
                    </div>
                  </div>
                </div>

                {user.role !== "platform_admin" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {user.status === "active" ? (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => setBanOpen((v) => !v)}
                        className="min-h-[38px] px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Banned Akun</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={handleUnban}
                        className="min-h-[38px] px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cabut Ban</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleDelete}
                      className="min-h-[38px] px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hapus Akun</span>
                    </button>
                  </div>
                )}
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`mb-4 p-3 rounded-xl border text-xs ${
                    feedback.type === "ok"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-red-500/10 border-red-500/30 text-red-300"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {user.status !== "active" && user.bannedReason && (
                <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                  <strong>Alasan Banned:</strong> {user.bannedReason}
                  {user.bannedUntil && (
                    <span className="block mt-1 font-mono text-[11px] text-amber-300">
                      Berlaku hingga: {formatIsoToJakartaDisplay(user.bannedUntil)}
                    </span>
                  )}
                </div>
              )}

              {banOpen && (
                <div className="mb-4 p-4 rounded-xl bg-[#14161D] border border-amber-500/35 flex flex-col gap-3 text-xs">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <select
                      value={banDuration}
                      onChange={(e) => setBanDuration(e.target.value as BanDurationPreset)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#1C1F29] border border-white/10 text-white"
                    >
                      <option value="24h">24 Jam</option>
                      <option value="7d">7 Hari</option>
                      <option value="30d">30 Hari</option>
                      <option value="permanent">Permanen</option>
                    </select>
                    <input
                      type="text"
                      value={banReason}
                      onChange={(e) => setBanReason(e.target.value)}
                      placeholder="Masukkan alasan banned (min. 4 karakter)..."
                      className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#1C1F29] border border-white/10 text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBanOpen(false)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-white/75 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busyAction || banReason.trim().length < 4}
                      onClick={handleBan}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      Konfirmasi Banned
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/10 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">Tanggal Terdaftar</span>
                  <span className="text-slate-200 font-medium">
                    {formatIsoToJakartaDisplay(user.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Satu Akun Satu Bidang</span>
                  <span className="text-emerald-400 font-medium">Terkonfirmasi (V3)</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Wilayah</span>
                  <span className="text-slate-200 font-medium">{user.profile?.regionName || "-"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Cabang Game</span>
                  <span className="text-slate-200 font-medium">{user.profile?.gameName || "-"}</span>
                </div>
              </div>
            </QuietSurface>

            {/* Profile Info & Rating */}
            <QuietSurface radius="2xl" elevation="raised" className="p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#D91147]" aria-hidden="true" /> Profil Terhubung &amp; Performa
              </h2>

              {user.profile ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-800/40 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white">{user.profile.displayName}</h3>
                        <span className="text-xs text-[#F6D776] font-mono">({user.profile.ign})</span>
                        <StatusBadge
                          status={
                            user.profile.verificationStatus === "verified"
                              ? "verified"
                              : user.profile.verificationStatus === "suspended"
                              ? "suspended"
                              : "under_review"
                          }
                          size="sm"
                        />
                        {(() => {
                          const spMeta = user.profile?.specialCardType
                            ? getSpecialCardMeta(user.profile.specialCardType)
                            : null;
                          if (!spMeta) return null;
                          return (
                            <span
                              title={user.profile?.specialCardLabel || spMeta.name}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] font-extrabold uppercase border"
                              style={{
                                borderColor: `${spMeta.primaryAccent}85`,
                                color: spMeta.primaryAccent,
                                backgroundColor: `${spMeta.primaryAccent}1A`,
                              }}
                            >
                              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>
                                #{spMeta.kastaRank} {spMeta.shortLabel}
                              </span>
                            </span>
                          );
                        })()}
                      </div>
                      <p className="text-xs font-mono text-slate-300">
                        {user.profile.esportId}
                        {user.profile.verifiedBadgeNo ? ` | Lencana: ${user.profile.verifiedBadgeNo}` : ""}
                        {user.profile.specialCardLabel ? ` | ${user.profile.specialCardLabel}` : ""}
                      </p>
                      <p className="text-xs text-slate-400 capitalize">
                        Entitas: {user.profile.entityType}
                        {user.profile.roleName ? ` | Peran: ${user.profile.roleName}` : ""}
                        {user.profile.rarityTier ? ` | Rarity: ${user.profile.rarityTier}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/cards"
                        className="min-h-[38px] px-3 py-2 rounded-xl bg-[#D8A93A]/15 hover:bg-[#D8A93A]/25 text-xs text-[#FDE68A] font-semibold flex items-center gap-1.5 transition-colors border border-[#D8A93A]/35"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Studio Kartu</span>
                      </Link>
                      {(() => {
                        const entity = user.profile.entityType || "player";
                        const path = `/${entity}/${user.profile.slug}`;
                        const webUrl =
                          typeof window !== "undefined" &&
                          (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
                            ? `http://localhost:3000${path}`
                            : `${(process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app").replace(/\/$/, "")}${path}`;

                        return (
                          <a
                            href={webUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 flex items-center gap-1.5 transition-colors border border-white/10"
                          >
                            Buka Profil Publik <ExternalLink className="w-3.5 h-3.5 text-[#D91147]" aria-hidden="true" />
                          </a>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Rating & Activity Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.08]">
                      <span className="text-slate-400 flex items-center gap-1.5 mb-1">
                        <Trophy className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" /> OVR Rating
                      </span>
                      <span className="font-mono text-lg font-extrabold text-[#F6D776]">
                        {user.rating?.ovr !== null && user.rating?.ovr !== undefined
                          ? user.rating.ovr
                          : "Belum dinilai"}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.08]">
                      <span className="text-slate-400 block mb-1">Poin ESBR</span>
                      <span className="font-mono text-lg font-extrabold text-white">
                        {user.rating?.esbrPoints !== null && user.rating?.esbrPoints !== undefined
                          ? user.rating.esbrPoints.toLocaleString("id-ID")
                          : "-"}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.08]">
                      <span className="text-slate-400 block mb-1">Pertandingan (M / K)</span>
                      <span className="font-mono text-sm font-bold text-white">
                        {user.rating
                          ? `${user.rating.matchesPlayed} (${user.rating.wins}M / ${user.rating.losses}K)`
                          : "0 (0M / 0K)"}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.08]">
                      <span className="text-slate-400 block mb-1">Kelengkapan &amp; Interaksi</span>
                      <span className="font-mono text-sm font-bold text-emerald-300">
                        {user.profile.completenessScore ?? 0}% | {user.profile.likesCount ?? 0} Suka
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-slate-400 bg-slate-800/20 rounded-xl border border-white/5">
                  <p className="text-sm">Pengguna belum menyelesaikan onboarding atau belum membuat kartu profil.</p>
                </div>
              )}
            </QuietSurface>

            {/* UU PDP Private Data Dossier Preview */}
            <QuietSurface radius="2xl" elevation="raised" className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-rose-300 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-rose-400" aria-hidden="true" /> Data Privat &amp; Kontak Terproteksi (UU PDP)
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/25">
                  Akses Internal Admin
                </span>
              </div>

              {user.profilePrivate ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.06]">
                    <span className="text-slate-400 block mb-1">Nama Lengkap / PIC</span>
                    <span className="text-white font-semibold">
                      {user.profilePrivate.fullName || user.profilePrivate.managerName || "Belum diisi"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.06]">
                    <span className="text-slate-400 block mb-1">Nomor WhatsApp</span>
                    <span className="text-white font-mono">
                      {user.profilePrivate.whatsappE164 || user.profilePrivate.managerWhatsapp || "Belum diisi"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.06]">
                    <span className="text-slate-400 block mb-1">Email Kontak Privat</span>
                    <span className="text-white font-mono break-all">
                      {user.profilePrivate.contactEmail || "Belum diisi"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.06]">
                    <span className="text-slate-400 block mb-1">ID In-Game &amp; Server</span>
                    <span className="text-white font-mono">
                      {user.profilePrivate.gameAccountId
                        ? `${user.profilePrivate.gameAccountId}${
                            user.profilePrivate.gameServer ? ` (${user.profilePrivate.gameServer})` : ""
                          }`
                        : "Belum diisi"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.06] sm:col-span-2">
                    <span className="text-slate-400 block mb-1">Domisili / Alamat &amp; Kecamatan</span>
                    <span className="text-white">
                      {[user.profilePrivate.addressStreet, user.profilePrivate.kecamatan]
                        .filter(Boolean)
                        .join(", ") || "Belum diisi"}
                    </span>
                  </div>
                  {(user.profilePrivate.managerName || user.profilePrivate.managerRole) && (
                    <div className="p-3.5 rounded-xl bg-[#14161D] border border-white/[0.06] sm:col-span-2 lg:col-span-3">
                      <span className="text-slate-400 block mb-1">Pengurus / Manajer Organisasi</span>
                      <span className="text-white">
                        {[
                          user.profilePrivate.managerName,
                          user.profilePrivate.managerRole ? `(${user.profilePrivate.managerRole})` : "",
                          user.profilePrivate.managerWhatsapp ? `WA: ${user.profilePrivate.managerWhatsapp}` : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#14161D] border border-white/[0.06] text-xs text-slate-400">
                  Belum ada catatan data privat yang tersimpan pada tabel profile_private untuk profil ini.
                </div>
              )}
            </QuietSurface>
          </div>
        )}
      </main>
    </div>
  );
}
