"use client";

import React, { useEffect, useState, useCallback } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Flag, Loader2, CheckCircle2, XCircle, Ban, AlertTriangle } from "lucide-react";
import {
  getReportsAdminAction,
  resolveReportAdminAction,
} from "@/app/actions/modules";

export default function AdminReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const res = await getReportsAdminAction();
    if (res.success) setReports(res.reports);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleAction = async (
    id: string,
    status: "resolved" | "dismissed",
    suspendProfileId?: string | null
  ) => {
    const res = await resolveReportAdminAction({ id, status, suspendProfileId });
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

  return (
    <div className="min-h-screen bg-[#05051A] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="border-b border-[#242456] pb-5">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
            <Flag className="w-7 h-7 text-[#D4AF37]" />
            <span>Moderasi Laporan &amp; Aduan (Live)</span>
          </h1>
          <p className="text-xs text-[#8E97B4] mt-1">
            Menampilkan seluruh laporan profil publik serta pesan masuk formulir kontak dari public.reports.
          </p>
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

        <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-x-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8E97B4]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memuat antrean laporan...</span>
            </div>
          ) : reports.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#8E97B4]">
              Tidak ada laporan konten atau aduan masuk saat ini.
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="bg-[#14143A] border-b border-[#242456] text-[#C8CEEA] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">Tipe / Kategori</th>
                  <th className="py-3.5 px-4">Rincian Aduan</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242456]">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-[#14143A]/40">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-[#FF4D79] uppercase block">
                        {r.target_type || "profile"}
                      </span>
                      <span className="text-[#8E97B4]">{r.category || "-"}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#C8CEEA] max-w-md">
                      <p className="line-clamp-3">{r.description || r.reason || "-"}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded font-mono text-xs ${
                          r.status === "resolved"
                            ? "bg-[#2BB673]/20 text-[#2BB673]"
                            : r.status === "dismissed"
                            ? "bg-white/10 text-[#8E97B4]"
                            : "bg-[#D4AF37]/20 text-[#D4AF37]"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAction(r.id, "resolved")}
                          className="px-2.5 py-1 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 text-[#2BB673] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Selesai</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(r.id, "dismissed")}
                          className="px-2.5 py-1 rounded-lg bg-[#14143A] hover:bg-[#1D1D4A] text-[#C8CEEA] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Abaikan</span>
                        </button>
                        {r.target_type === "profile" && r.target_id && (
                          <button
                            type="button"
                            onClick={() => handleAction(r.id, "resolved", r.target_id)}
                            className="px-2.5 py-1 rounded-lg bg-[#F04438]/15 hover:bg-[#F04438]/30 text-[#F87171] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Tangguhkan Profil</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
