"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AdminNavbar } from "@/components/AdminNavbar";
import {
  Users,
  Search,
  Loader2,
  Trash2,
  Ban,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Unlock,
  MailCheck,
  ShieldAlert,
  Sparkles,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { DataTable, StatusBadge, Button, Input, Select, Dialog } from "@esport-sumbar/ui";
import {
  getAdminUsersAction,
  deleteAdminUserAction,
  banAdminUserAction,
  unblockAdminUserAction,
  purgeStagingAccountsAction,
  exportAdminUsersDataAction,
  type AdminUserItem,
  type BanDurationPreset,
} from "@/app/actions/users";
import {
  downloadUsersExcelWorkbook,
  downloadUsersPdfReport,
} from "@/lib/export-users";
import { formatIsoToJakartaDisplay, getSpecialCardMeta } from "@esport-sumbar/domain";
import { invalidateAdminCache } from "@/lib/cache/client-cache";

const USERS_PER_PAGE = 25;

const BRANCH_LABELS: Record<string, string> = {
  all: "Semua Bidang",
  player: "Pemain",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue / Arena",
  organizer: "Event Organizer (EO)",
  campus: "Kampus",
  school: "Sekolah",
};

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [branch, setBranch] = useState("all");
  const [viewMode, setViewMode] = useState<"active" | "blocked">("active");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [totalActive, setTotalActive] = useState(0);
  const [totalBlocked, setTotalBlocked] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stagingCount, setStagingCount] = useState(0);
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Action dialogs: Delete Account vs Ban Account
  const [targetToDelete, setTargetToDelete] = useState<AdminUserItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [targetToBan, setTargetToBan] = useState<AdminUserItem | null>(null);
  const [banDuration, setBanDuration] = useState<BanDurationPreset>("permanent");
  const [banReason, setBanReason] = useState("");
  const [isBanning, setIsBanning] = useState(false);

  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  // Batch purge state
  const [isPurgeOpen, setIsPurgeOpen] = useState(false);
  const [isPurging, setIsPurging] = useState(false);

  // Export Excel / PDF state
  const [exportingFormat, setExportingFormat] = useState<"excel" | "pdf" | null>(null);

  // Alert/toast notification
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Debounce search for snappy server-side pagination
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 260);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [branch, viewMode]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getAdminUsersAction({
        viewMode,
        search: debouncedSearch,
        branch,
        page,
        pageSize: USERS_PER_PAGE,
      });
      if (res.success) {
        setUsers(res.users);
        setTotalActive(res.totalActive);
        setTotalBlocked(res.totalBlocked);
        setTotalPages(res.totalPages);
        setStagingCount(res.stagingCount);
        if (res.currentAdminId) setCurrentAdminId(res.currentAdminId);
      } else {
        setNotification({
          type: "error",
          message: res.error || "Gagal memuat pengguna dari Supabase",
        });
      }
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Terjadi kesalahan koneksi",
      });
    } finally {
      setIsLoading(false);
    }
  }, [viewMode, debouncedSearch, branch, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleDeleteUser = async () => {
    if (!targetToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteAdminUserAction(targetToDelete.accountId);
      if (res.success) {
        invalidateAdminCache("admin:users:");
        invalidateAdminCache("admin:dashboard:");
        setNotification({ type: "success", message: res.message });
        setTargetToDelete(null);
        await loadUsers();
      } else {
        setNotification({
          type: "error",
          message: res.message || res.error || "Gagal menghapus akun",
        });
      }
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Kesalahan server saat menghapus akun",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const openBanModal = (item: AdminUserItem) => {
    setTargetToBan(item);
    setBanDuration("permanent");
    setBanReason("");
  };

  const handleBanUser = async () => {
    if (!targetToBan) return;
    setIsBanning(true);
    try {
      const res = await banAdminUserAction(targetToBan.accountId, {
        duration: banDuration,
        reason: banReason,
      });
      if (res.success) {
        invalidateAdminCache("admin:users:");
        invalidateAdminCache("admin:dashboard:");
        setNotification({ type: "success", message: res.message });
        setTargetToBan(null);
        setBanReason("");
        await loadUsers();
      } else {
        setNotification({
          type: "error",
          message: res.message || res.error || "Gagal memblokir akun",
        });
      }
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message: err instanceof Error ? err.message : "Kesalahan server saat memblokir akun",
      });
    } finally {
      setIsBanning(false);
    }
  };

  const handleUnblockUser = async (
    item: AdminUserItem,
    mode: "restore" | "release_email"
  ) => {
    setUnblockingId(item.accountId);
    try {
      const res = await unblockAdminUserAction(item.accountId, mode);
      if (res.success) {
        invalidateAdminCache("admin:users:");
        invalidateAdminCache("admin:dashboard:");
        setNotification({ type: "success", message: res.message });
        await loadUsers();
      } else {
        setNotification({
          type: "error",
          message: res.message || res.error || "Gagal memproses akun terblokir.",
        });
      }
    } finally {
      setUnblockingId(null);
    }
  };

  const handlePurgeStaging = async () => {
    setIsPurging(true);
    try {
      const res = await purgeStagingAccountsAction();
      if (res.success) {
        setNotification({ type: "success", message: res.message });
        setIsPurgeOpen(false);
        invalidateAdminCache("admin:users:");
        invalidateAdminCache("admin:dashboard:");
        await loadUsers();
      } else {
        setNotification({
          type: "error",
          message: res.message || res.error || "Gagal membersihkan akun staging",
        });
      }
    } finally {
      setIsPurging(false);
    }
  };

  const handleExportUsers = async (format: "excel" | "pdf") => {
    if (exportingFormat !== null) return;
    setExportingFormat(format);
    setNotification(null);
    try {
      const res = await exportAdminUsersDataAction({
        status: viewMode,
        branch,
        search: debouncedSearch,
        format,
      });

      if (!res.success || !res.data) {
        setNotification({
          type: "error",
          message: res.error || "Gagal menyiapkan data export pengguna.",
        });
        return;
      }

      if (res.data.rows.length === 0) {
        setNotification({
          type: "error",
          message: "Tidak ada data pengguna yang sesuai dengan filter aktif untuk diekspor.",
        });
        return;
      }

      if (format === "excel") {
        await downloadUsersExcelWorkbook(res.data);
      } else {
        await downloadUsersPdfReport(res.data);
      }

      const formatName = format === "excel" ? "Excel" : "PDF";
      setNotification({
        type: "success",
        message: `Berhasil mengunduh ${formatName} (${res.data.rows.length.toLocaleString("id-ID")} data pengguna | ${res.data.summary.filterLabel}).`,
      });
    } catch (err: unknown) {
      setNotification({
        type: "error",
        message:
          err instanceof Error
            ? `Gagal menghasilkan dokumen ${format.toUpperCase()}: ${err.message}`
            : `Terjadi kesalahan saat mengekspor data ${format.toUpperCase()}.`,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const activeScopeSummary = [
    viewMode === "blocked" ? "Akun Terblokir / Banned" : "Akun Aktif",
    BRANCH_LABELS[branch] || branch,
    debouncedSearch ? `Kata kunci: "${debouncedSearch}"` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  const COLUMNS = [
    {
      key: "id",
      header: "ID Akun / ESPORT ID",
      render: (item: AdminUserItem) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-[#D8A93A]">{item.esportId}</span>
            {item.isStaging && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/20 font-semibold">
                STAGING
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] text-white/40">{item.id.slice(0, 8)}...</span>
        </div>
      ),
    },
    {
      key: "displayName",
      header: "Nama Pengguna",
      render: (item: AdminUserItem) => {
        const specialMeta = item.specialCardType
          ? getSpecialCardMeta(item.specialCardType)
          : null;
        return (
          <div className="flex items-center gap-2.5">
            {item.avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.avatarUrl}
                alt=""
                loading="lazy"
                className="w-8 h-8 rounded-lg object-cover border border-white/10"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs text-white">
                {item.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-xs text-white truncate">{item.displayName}</span>
                {specialMeta && (
                  <span
                    title={item.specialCardLabel || specialMeta.name}
                    className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded font-mono text-[9px] font-extrabold uppercase border shrink-0"
                    style={{
                      borderColor: `${specialMeta.primaryAccent}85`,
                      color: specialMeta.primaryAccent,
                      backgroundColor: `${specialMeta.primaryAccent}1A`,
                    }}
                  >
                    <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                    <span>
                      #{specialMeta.kastaRank} {specialMeta.shortLabel}
                    </span>
                  </span>
                )}
              </div>
              <span className="text-[11px] text-white/50 truncate">{item.email}</span>
              {viewMode === "blocked" && item.bannedReason && (
                <span className="text-[10px] text-amber-300/90 truncate max-w-[240px] mt-0.5">
                  Alasan: {item.bannedReason}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "branch",
      header: "Bidang",
      render: (item: AdminUserItem) => (
        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/10 text-white/80 uppercase">
          {item.branch}
        </span>
      ),
    },
    {
      key: "region",
      header: viewMode === "blocked" ? "Masa Ban" : "Wilayah",
      render: (item: AdminUserItem) =>
        viewMode === "blocked" ? (
          <span className="font-mono text-[11px] text-amber-300">
            {item.bannedUntil ? `s/d ${formatIsoToJakartaDisplay(item.bannedUntil)}` : "Permanen"}
          </span>
        ) : (
          <span className="text-xs text-white/80">{item.region}</span>
        ),
    },
    {
      key: "role",
      header: "Peran",
      render: (item: AdminUserItem) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
            item.role === "platform_admin" || item.role === "admin"
              ? "bg-[#FF1752]/20 text-[#FF4D77] border border-[#FF1752]/30"
              : "bg-white/5 text-white/50"
          }`}
        >
          {item.role}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: AdminUserItem) =>
        viewMode === "blocked" ? (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-rose-500/20 text-rose-300 border border-rose-500/35">
            BANNED
          </span>
        ) : (
          <StatusBadge status={item.status as any} size="sm" />
        ),
    },
    {
      key: "action",
      header: "Aksi",
      render: (item: AdminUserItem) => {
        const isProtected =
          item.role === "platform_admin" ||
          (Boolean(currentAdminId) && item.accountId === currentAdminId);

        if (viewMode === "blocked") {
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={unblockingId === item.accountId}
                onClick={() => handleUnblockUser(item, "restore")}
                className="px-2.5 py-1.5 rounded-lg bg-[#2BB673]/15 hover:bg-[#2BB673]/25 text-[#6EE7B7] border border-[#2BB673]/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Cabut ban dan aktifkan kembali akun serta profilnya"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Cabut Ban</span>
              </button>
              <button
                type="button"
                disabled={unblockingId === item.accountId}
                onClick={() => handleUnblockUser(item, "release_email")}
                className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Hapus akun permanen dan bebaskan email untuk daftar ulang"
              >
                <MailCheck className="w-3.5 h-3.5" />
                <span>Hapus &amp; Bebaskan</span>
              </button>
            </div>
          );
        }

        return (
          <div className="flex items-center gap-1.5">
            <Link
              href={`/users/${item.id}`}
              prefetch={false}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
              title="Lihat Detail Profil"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            {!isProtected && (
              <>
                <button
                  type="button"
                  onClick={() => openBanModal(item)}
                  className="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  title="Banned Akun (Blokir login & email)"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Ban</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTargetToDelete(item)}
                  className="px-2 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  title="Hapus Akun Permanen (Email tetap bebas untuk daftar ulang)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Hapus</span>
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto max-w-[1440px] w-full mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col gap-1 border-b border-white/[0.08] pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-tight flex items-center gap-2.5">
                <Users className="w-7 h-7 text-[#D91147]" />
                <span>Manajemen Pengguna, Hapus &amp; Banned</span>
              </h1>
              <p className="text-xs text-[#9BA3C2] mt-1">
                Pisahkan tindakan <strong className="text-red-300">Hapus Akun</strong> (bebaskan email untuk daftar ulang) dan{" "}
                <strong className="text-amber-300">Banned Akun</strong> (blokir login &amp; email pelanggar dengan durasi + alasan).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportUsers("excel")}
                disabled={exportingFormat !== null}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 hover:text-emerald-200 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                title={`Unduh Excel (.xlsx) khusus data pengguna sesuai filter aktif (${activeScopeSummary})`}
              >
                {exportingFormat === "excel" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{exportingFormat === "excel" ? "Menyiapkan Excel..." : "Export Excel (.xlsx)"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportUsers("pdf")}
                disabled={exportingFormat !== null}
                className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#D91147]/20 to-[#D8A93A]/20 hover:from-[#D91147]/30 hover:to-[#D8A93A]/30 border border-[#D8A93A]/45 text-[#F6D776] hover:text-white transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A93A]"
                title={`Unduh laporan PDF resmi khusus data pengguna sesuai filter aktif (${activeScopeSummary})`}
              >
                {exportingFormat === "pdf" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{exportingFormat === "pdf" ? "Menyiapkan PDF..." : "Export PDF"}</span>
              </button>

              <button
                type="button"
                onClick={loadUsers}
                disabled={isLoading}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/80 hover:text-white transition-all disabled:opacity-50 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#D8A93A]" : ""}`} aria-hidden="true" />
                <span>Segarkan</span>
              </button>

              {stagingCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsPurgeOpen(true)}
                  className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono"
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                >
                  Bersihkan {stagingCount} Akun Staging
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Notification Banner */}
        {notification && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
              notification.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-300"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="text-white/60 hover:text-white text-xs font-mono underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Active vs Banned/Blocked Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("active")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "active"
                ? "bg-[#D91147] text-white"
                : "bg-[#14161D] border border-white/[0.08] text-white/70 hover:text-white"
            }`}
          >
            Akun Aktif ({totalActive.toLocaleString("id-ID")})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("blocked")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              viewMode === "blocked"
                ? "bg-amber-500 text-[#0B0C10]"
                : "bg-[#14161D] border border-white/[0.08] text-white/70 hover:text-white"
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Terblokir / Banned ({totalBlocked.toLocaleString("id-ID")})</span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col gap-2.5 bg-[#14161D] p-4 rounded-xl border border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px]">
              <Input
                placeholder="Cari nama, IGN, email, atau ESPORT ID (pencarian server-side)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="w-48">
              <Select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                options={[
                  { value: "all", label: "Semua Bidang" },
                  { value: "player", label: "Pemain" },
                  { value: "coach", label: "Pelatih" },
                  { value: "team", label: "Tim" },
                  { value: "community", label: "Komunitas" },
                  { value: "venue", label: "Venue" },
                  { value: "organizer", label: "Event Organizer (EO)" },
                  { value: "campus", label: "Kampus" },
                  { value: "school", label: "Sekolah" },
                ]}
              />
            </div>
          </div>
          <p className="text-[11px] text-[#9BA3C2]">
            Cakupan export aktif (khusus data &amp; detail pengguna):{" "}
            <span className="font-mono text-[#E2E8F0]">{activeScopeSummary}</span>
          </p>
        </div>

        {/* Users Table (Server-Side Paginated for Unlimited Scale) */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-white/40 text-xs gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#D8A93A]" />
            <span>Memuat data pengguna dari Supabase...</span>
          </div>
        ) : (
          <DataTable
            columns={COLUMNS}
            data={users}
            keyExtractor={(item: AdminUserItem) => item.id}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            emptyMessage={
              viewMode === "blocked"
                ? "Tidak ada akun yang sedang dibanned / terblokir."
                : "Belum ada data pengguna yang cocok dengan kriteria pencarian."
            }
          />
        )}

        {/* DIALOG 1: BANNED AKUN (BLOCK LOGIN & EMAIL + SUSPEND PROFILES) */}
        <Dialog
          isOpen={!!targetToBan}
          onClose={() => !isBanning && setTargetToBan(null)}
          title={
            <div className="flex items-center gap-2 text-amber-400">
              <ShieldAlert className="w-5 h-5" />
              <span>Banned Akun Pengguna</span>
            </div>
          }
          description="Tindakan ini memblokir login & email pengguna di Supabase Auth serta menangguhkan seluruh profil publiknya."
          actions={
            <>
              <Button
                variant="ghost"
                size="sm"
                disabled={isBanning}
                onClick={() => setTargetToBan(null)}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isBanning || banReason.trim().length < 4}
                className="bg-amber-600 hover:bg-amber-500 text-white border-0 text-xs font-bold"
                onClick={handleBanUser}
              >
                {isBanning ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Memproses Banned...
                  </span>
                ) : (
                  "Konfirmasi Banned Akun"
                )}
              </Button>
            </>
          }
        >
          {targetToBan && (
            <div className="flex flex-col gap-3.5 text-xs">
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span className="text-white/50">Pengguna:</span>
                  <span className="font-bold text-white">{targetToBan.displayName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">Email (akan diblokir):</span>
                  <span className="font-mono text-amber-300">{targetToBan.email}</span>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">Durasi Banned</label>
                <select
                  value={banDuration}
                  onChange={(e) => setBanDuration(e.target.value as BanDurationPreset)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.12] text-white"
                >
                  <option value="24h">24 Jam (Peringatan Ringan)</option>
                  <option value="7d">7 Hari (Skorsing Sementara)</option>
                  <option value="30d">30 Hari (Pelanggaran Sedang)</option>
                  <option value="permanent">Permanen (Pelanggaran Berat)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">
                  Alasan Pemblokiran (Wajib, min. 4 karakter) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Contoh: Pemalsuan identitas turnamen / perilaku toksik berulang..."
                  className="p-3 rounded-xl bg-[#1C1F29] border border-white/[0.12] text-white"
                />
              </div>

              <p className="text-[11px] text-amber-200/85">
                Ban dapat dicabut kapan saja melalui tab <strong>Terblokir / Banned</strong>. Jika Anda hanya ingin menghapus akun tanpa memblokir emailnya, gunakan tombol <strong>Hapus Akun</strong>.
              </p>
            </div>
          )}
        </Dialog>

        {/* DIALOG 2: HAPUS AKUN PERMANEN (BEBASKAN EMAIL) */}
        <Dialog
          isOpen={!!targetToDelete}
          onClose={() => !isDeleting && setTargetToDelete(null)}
          title={
            <div className="flex items-center gap-2 text-red-400">
              <Trash2 className="w-5 h-5" />
              <span>Hapus Akun Permanen (Email Tetap Bebas)</span>
            </div>
          }
          description="Menghapus seluruh profil, relasi, prestasi, dan akun dari Supabase sambil membebaskan email pengguna agar tidak terblokir."
          actions={
            <>
              <Button
                variant="ghost"
                size="sm"
                disabled={isDeleting}
                onClick={() => setTargetToDelete(null)}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-500 text-white border-0 text-xs font-bold"
                onClick={handleDeleteUser}
              >
                {isDeleting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Menghapus Akun...
                  </span>
                ) : (
                  "Hapus Akun & Bebaskan Email"
                )}
              </Button>
            </>
          }
        >
          {targetToDelete && (
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between items-center border-b border-white/[0.06] pb-2">
                <span className="text-white/50">Nama:</span>
                <span className="font-bold text-white">{targetToDelete.displayName}</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/[0.06] pb-2">
                <span className="text-white/50">Email:</span>
                <span className="font-mono text-white/90">{targetToDelete.email}</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/[0.06] pb-2">
                <span className="text-white/50">ESPORT ID:</span>
                <span className="font-mono text-[#D8A93A]">{targetToDelete.esportId}</span>
              </div>
              <p className="text-[11px] text-emerald-300/90 mt-1">
                Data profil, pengajuan verifikasi, prestasi, dan avatar akan dihapus permanen. Email pengguna otomatis dibebaskan (tidak diblokir) sehingga tetap bisa digunakan untuk mendaftar ulang.
              </p>
            </div>
          )}
        </Dialog>

        {/* DIALOG 3: BERSIHKAN AKUN STAGING */}
        <Dialog
          isOpen={isPurgeOpen}
          onClose={() => !isPurging && setIsPurgeOpen(false)}
          title={
            <div className="flex items-center gap-2 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
              <span>Bersihkan Akun Staging ({stagingCount} Akun)</span>
            </div>
          }
          description="Menghapus seluruh akun fiktif/pengujian tanpa memblokir email atau mengganggu akun pengguna riil."
          actions={
            <>
              <Button
                variant="ghost"
                size="sm"
                disabled={isPurging}
                onClick={() => setIsPurgeOpen(false)}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isPurging}
                className="bg-amber-600 hover:bg-amber-500 text-white border-0 text-xs font-bold"
                onClick={handlePurgeStaging}
              >
                {isPurging ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Membersihkan...
                  </span>
                ) : (
                  "Ya, Bersihkan Semua Akun Staging"
                )}
              </Button>
            </>
          }
        >
          <p className="text-xs text-white/75">
            Total <strong className="text-white">{stagingCount} akun staging</strong> akan dihapus permanen. Akun Administrator Platform dan akun pengguna riil tidak terpengaruh.
          </p>
        </Dialog>
      </main>
    </div>
  );
}
