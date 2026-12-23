"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  ArrowLeft,
  Shield,
  Mail,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ExternalLink,
  Clock,
  Ban,
  Trash2,
  Unlock,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { QuietSurface, StatusBadge } from "@esport-sumbar/ui";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import {
  getAdminUserDetailAction,
  banAdminUserAction,
  deleteAdminUserAction,
  unblockAdminUserAction,
  type BanDurationPreset,
} from "@/app/actions/users";

interface UserDetail {
  id: string;
  email: string;
  role: string;
  status: "active" | "inactive";
  bannedReason?: string | null;
  bannedUntil?: string | null;
  createdAt: string;
  profile?: {
    id: string;
    displayName: string;
    entityType: string;
    ign: string;
    esportId: string;
    verificationStatus: string;
    specialCardType?: string | null;
    specialCardLabel?: string | null;
    slug: string;
  } | null;
}

export function AdminUserDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [banOpen, setBanOpen] = useState(false);
  const [banDuration, setBanDuration] = useState<BanDurationPreset>("permanent");
  const [banReason, setBanReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const reloadDetail = async () => {
    if (!id) return;
    const res = await getAdminUserDetailAction(id);
    if (res.success && res.user) {
      setUser(res.user as any);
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
    <div className="min-h-screen bg-[#0B0C10] text-white flex">
      <AdminNavbar />

      <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 overflow-y-auto">
        <div className="mb-2 flex items-center justify-between border-b border-white/[0.08] pb-4">
          <Link
            href="/users"
            className="inline-flex items-center gap-2 text-xs font-semibold text-white/60 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Direktori Pengguna
          </Link>
          <span className="text-xs px-2.5 py-1 rounded bg-[#14161D] text-white/70 font-mono border border-white/[0.08]">
            ID: {id}
          </span>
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
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-600 to-rose-400 flex items-center justify-center text-white shadow-lg shadow-pink-600/20">
                    <User className="w-7 h-7" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-white">{user.email}</h1>
                    <div className="flex items-center gap-2 mt-1">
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
                        className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Banned Akun</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={handleUnban}
                        className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Cabut Ban</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleDelete}
                      className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Akun</span>
                    </button>
                  </div>
                )}
              </div>

              {feedback && (
                <div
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

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">Tanggal Terdaftar</span>
                  <span className="text-slate-300">
                    {new Date(user.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Satu Akun Satu Bidang</span>
                  <span className="text-emerald-400 font-medium">Terkonfirmasi (V3)</span>
                </div>
              </div>
            </QuietSurface>

            {/* Profile Info */}
            <QuietSurface radius="2xl" elevation="raised" className="p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-pink-400" /> Profil Terhubung
              </h2>

              {user.profile ? (
                <div className="p-4 rounded-xl bg-slate-800/40 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{user.profile.displayName}</h3>
                      <span className="text-xs text-pink-400 font-mono">({user.profile.ign})</span>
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
                    <p className="text-xs font-mono text-slate-400">
                      {user.profile.esportId}
                      {user.profile.specialCardLabel ? ` / ${user.profile.specialCardLabel}` : ""}
                    </p>
                    <p className="text-xs text-slate-400 capitalize">Entitas: {user.profile.entityType}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/cards"
                      className="px-3 py-2 rounded-xl bg-[#D8A93A]/15 hover:bg-[#D8A93A]/25 text-xs text-[#FDE68A] font-semibold flex items-center gap-1.5 transition-colors border border-[#D8A93A]/35"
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
                          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 flex items-center gap-1.5 transition-colors border border-white/5 hover:border-white/10"
                        >
                          Buka Profil Publik <ExternalLink className="w-3.5 h-3.5 text-pink-400" />
                        </a>
                      );
                    })()}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-slate-400 bg-slate-800/20 rounded-xl border border-white/5">
                  <p className="text-sm">Pengguna belum menyelesaikan onboarding atau belum membuat kartu profil.</p>
                </div>
              )}
            </QuietSurface>
          </div>
        )}
      </main>
    </div>
  );
}
