"use client";

import React, { useEffect, useState, useCallback } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Flag, Loader2, CheckCircle2, XCircle, Ban, AlertTriangle, Eye } from "lucide-react";
import {
  getReportsAdminAction,
  resolveReportAdminAction,
  type AdminReportItem,
} from "@/app/actions/modules";

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "under_review" | "resolved" | "dismissed">("all");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const res = await getReportsAdminAction();
    if (res.success) {
      setReports(res.reports);
    } else if (res.error) {
      setToast({ type: "err", text: res.error });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleAction = async (
    report: AdminReportItem,
    status: "under_review" | "resolved" | "dismissed",
    suspendProfileId?: string | null
  ) => {
    if (
      suspendProfileId &&
      !confirm(
        `Tangguhkan profil ${report.targetDisplayName || suspendProfileId} dan selesaikan laporan ini?`
      )
    ) {
      return;
    }

    setProcessingId(report.id);
    setToast(null);
    const res = await resolveReportAdminAction({
      id: report.id,
      source: report.source,
      status,
      suspendProfileId,
    });
    setProcessingId(null);

    if (res.success) {
      setToast({
        type: "ok",
        text: suspendProfileId
          ? "Laporan diselesaikan dan profil sasaran ditangguhkan."
          : `Status laporan diperbarui menjadi ${status}.`,
      });
      await loadReports();
    } else {
      setToast({ type: "err", text: res.error || "Gagal memproses laporan." });
    }
  };

  const filtered = reports.filter((r) =>
    statusFilter === "all" ? true : r.normalizedStatus === statusFilter
  );

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Flag className="w-7 h-7 text-[#D8A93A]" />
              <span>Moderasi Laporan &amp; Aduan (Live)</span>
            </h1>
            <p className="text-xs text-[#8B8F9C] mt-1">
              Menampilkan seluruh laporan pelanggaran profil (public.reports) serta laporan UGC publik (public.user_reports).
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-[#14161D] p-1 rounded-xl border border-white/[0.09] self-start">
            {[
              { id: "all", label: `Semua (${reports.length})` },
              {
                id: "pending",
                label: `Baru (${reports.filter((r) => r.normalizedStatus === "pending").length})`,
              },
              {
                id: "under_review",
                label: `Ditinjau (${reports.filter((r) => r.normalizedStatus === "under_review").length})`,
              },
              {
                id: "resolved",
                label: `Selesai (${reports.filter((r) => r.normalizedStatus === "resolved").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#D91147] text-white"
                    : "text-[#8B8F9C] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {toast && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              toast.type === "ok"
                ? "bg-[#2BB673]/10 border-[#2BB673]/40 text-[#2BB673]"
                : "bg-[#F04438]/10 border-[#F04438]/40 text-[#F87171]"
            }`}
          >
            {toast.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{toast.text}</span>
          </div>
        )}

        <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] overflow-x-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8B8F9C]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memuat antrean laporan...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#8B8F9C]">
              Tidak ada laporan konten atau aduan yang cocok dengan filter saat ini.
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[820px]">
              <thead className="bg-[#1C1F29] border-b border-white/[0.09] text-[#A8ABB6] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">Sumber &amp; Sasaran</th>
                  <th className="py-3.5 px-4">Kategori &amp; Rincian</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {filtered.map((r) => {
                  const busy = processingId === r.id;
                  return (
                    <tr key={`${r.source}-${r.id}`} className="hover:bg-[#1C1F29]/40">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px] uppercase text-[#A8ABB6]">
                            {r.source === "user_reports" ? "UGC" : "PROFIL"}
                          </span>
                          <span className="font-mono font-bold text-[#FF4D79] uppercase">
                            {r.targetType}
                          </span>
                        </div>
                        {r.targetDisplayName ? (
                          <div>
                            <span className="font-semibold text-white block">
                              {r.targetDisplayName}
                            </span>
                            <span className="font-mono text-[11px] text-[#8B8F9C]">
                              {r.targetEsportId || r.targetProfileId?.slice(0, 8)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-mono text-[11px] text-[#8B8F9C]">
                            {r.targetProfileId ? `ID: ${r.targetProfileId.slice(0, 8)}...` : "Tanpa profil"}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#A8ABB6] max-w-md">
                        <span className="font-mono text-[11px] text-[#D8A93A] uppercase block mb-0.5">
                          {r.category}
                        </span>
                        <p className="line-clamp-3 leading-relaxed">{r.reason}</p>
                        <span className="text-[10px] text-[#8B8F9C] font-mono mt-1 block">
                          {new Date(r.createdAt).toLocaleString("id-ID")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded font-mono text-xs ${
                            r.normalizedStatus === "resolved"
                              ? "bg-[#2BB673]/20 text-[#2BB673]"
                              : r.normalizedStatus === "dismissed"
                              ? "bg-white/10 text-[#8B8F9C]"
                              : r.normalizedStatus === "under_review"
                              ? "bg-sky-500/20 text-sky-300"
                              : "bg-[#D8A93A]/20 text-[#D8A93A]"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAction(r, "under_review")}
                            className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Tinjau</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAction(r, "resolved")}
                            className="px-2.5 py-1 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 text-[#2BB673] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Selesai</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAction(r, "dismissed")}
                            className="px-2.5 py-1 rounded-lg bg-[#1C1F29] hover:bg-[#252936] text-[#A8ABB6] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Abaikan</span>
                          </button>
                          {r.targetProfileId && r.targetVerificationStatus !== "suspended" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAction(r, "resolved", r.targetProfileId)}
                              className="px-2.5 py-1 rounded-lg bg-[#F04438]/15 hover:bg-[#F04438]/30 text-[#F87171] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Tangguhkan Profil</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
