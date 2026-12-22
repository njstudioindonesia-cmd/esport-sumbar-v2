"use client";

import React, { useEffect, useState } from "react";
import { Trophy, CheckCircle2, XCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import {
  decideTournamentRatingApprovalAction,
  listAdminTournamentsAction,
  type AdminTournamentRow,
} from "@/app/actions/tournaments";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/cache/client-cache";

export default function AdminTournamentsGovernancePage() {
  const [rows, setRows] = useState<AdminTournamentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<"all" | "pending_admin" | "approved">("all");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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
      const res = await listAdminTournamentsAction();
      if (res.success) {
        setRows(res.data);
        setAdminCache(cacheKey, res.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(false);
  }, []);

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

  const pendingCount = rows.filter((r) => r.ratingApprovalStatus === "pending_admin").length;
  const approvedCount = rows.filter((r) => r.isRated && r.ratingApprovalStatus === "approved").length;
  const filteredRows = rows.filter((r) => {
    if (filterTab === "pending_admin") return r.ratingApprovalStatus === "pending_admin";
    if (filterTab === "approved") return r.isRated && r.ratingApprovalStatus === "approved";
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />
      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Trophy className="w-7 h-7 text-[#D8A93A]" />
              <span>Tata Kelola Turnamen &amp; Pengesahan Rating</span>
            </h1>
            <p className="text-xs text-[#8B8F9C] mt-1">
              Setujui pengajuan bobot Rating ESBR dari seluruh turnamen yang dibuat Event Organizer (Tier 1 sampai Tier 4).
            </p>
          </div>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={loading}
            className="min-h-[42px] px-4 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/[0.09] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 text-[#D8A93A] ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
          {[
            { id: "all" as const, label: `Semua (${rows.length})` },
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
          <div className="p-12 rounded-2xl bg-[#14161D] border border-white/[0.09] text-center text-xs text-[#8B8F9C]">
            {filterTab === "pending_admin"
              ? "Tidak ada turnamen yang menunggu pengesahan rating saat ini."
              : "Belum ada turnamen yang diterbitkan oleh Event Organizer."}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredRows.map((t) => (
              <div
                key={t.id}
                className="p-5 rounded-2xl bg-[#14161D] border border-white/[0.09] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5 text-[11px] font-mono">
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
                  <h2 className="font-heading text-xl font-bold text-white">{t.title}</h2>
                  <p className="text-xs text-[#8B8F9C] mt-1">
                    EO: <strong className="text-white">{t.organizerName}</strong>{" "}
                    {t.organizerVerified ? "(Terverifikasi)" : "(Belum Terverifikasi)"} • Prize Pool
                    Rp {t.prizePoolIdr.toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === t.id || (t.isRated && t.ratingApprovalStatus === "approved")}
                    onClick={() => handleDecision(t.id, t.title, "approved")}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#2BB673] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Sahkan Rated</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === t.id || t.ratingApprovalStatus === "rejected"}
                    onClick={() => handleDecision(t.id, t.title, "rejected")}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Tolak Rated</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
