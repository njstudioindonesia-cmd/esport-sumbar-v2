"use client";

import React, { useEffect, useState } from "react";
import { Trophy, CheckCircle2, XCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import {
  decideTournamentRatingApprovalAction,
  listAdminTournamentsAction,
  type AdminTournamentRow,
} from "@/app/actions/tournaments";

export default function AdminTournamentsGovernancePage() {
  const [rows, setRows] = useState<AdminTournamentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await listAdminTournamentsAction();
      if (res.success) setRows(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (id: string, decision: "approved" | "rejected") => {
    setBusyId(id);
    try {
      const res = await decideTournamentRatingApprovalAction(id, decision);
      if (res.success) await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#05051A] text-white flex flex-col lg:flex-row">
      <AdminNavbar />
      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242456] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Trophy className="w-7 h-7 text-[#D4AF37]" />
              <span>Tata Kelola Turnamen &amp; Pengesahan Rating</span>
            </h1>
            <p className="text-xs text-[#8E97B4] mt-1">
              Setujui bobot Rating ESBR untuk turnamen Tier 1 (Nasional/Pro) dan Tier 2 (Provinsi Sumbar).
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="min-h-[42px] px-4 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 text-[#D4AF37] ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {loading ? (
          <div className="p-10 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center text-xs text-[#8E97B4]">
            Memuat daftar turnamen dari Supabase...
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center text-xs text-[#8E97B4]">
            Belum ada turnamen yang diterbitkan oleh Event Organizer.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {rows.map((t) => (
              <div
                key={t.id}
                className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#14143A] text-[#D4AF37] uppercase font-bold">
                      {t.tier}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#14143A] text-white uppercase">
                      {t.gameId}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase ${
                        t.ratingApprovalStatus === "approved"
                          ? "bg-[#2BB673]/20 text-[#2BB673]"
                          : t.ratingApprovalStatus === "pending_admin"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-white/10 text-[#8E97B4]"
                      }`}
                    >
                      Rating: {t.ratingApprovalStatus}
                    </span>
                  </div>
                  <h2 className="font-heading text-xl font-bold text-white">{t.title}</h2>
                  <p className="text-xs text-[#8E97B4] mt-1">
                    EO: <strong className="text-white">{t.organizerName}</strong>{" "}
                    {t.organizerVerified ? "(Terverifikasi)" : "(Belum Terverifikasi)"} • Prize Pool
                    Rp {t.prizePoolIdr.toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === t.id || (t.isRated && t.ratingApprovalStatus === "approved")}
                    onClick={() => handleDecision(t.id, "approved")}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#2BB673] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Sahkan Rated</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === t.id || t.ratingApprovalStatus === "rejected"}
                    onClick={() => handleDecision(t.id, "rejected")}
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
