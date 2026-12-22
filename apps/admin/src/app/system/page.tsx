"use client";

import React, { useEffect, useState } from "react";
import {
  GitCommit,
  RefreshCw,
  Database,
  HardDrive,
  FolderArchive,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { getSystemStorageAction, type SystemStorageMetrics } from "@/app/actions/system";

interface BuildInfo {
  app: string;
  version: string;
  commitHash: string;
  commitBranch: string;
  buildTime: string;
  environment: string;
  nodeVersion: string;
  nextVersion: string;
}

export default function AdminSystemObservabilityPage() {
  const [buildInfo, setBuildInfo] = useState<BuildInfo | null>(null);
  const [storageMetrics, setStorageMetrics] = useState<SystemStorageMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<string>("");

  const loadSystemData = async () => {
    setIsLoading(true);
    try {
      const [buildRes, storageRes] = await Promise.all([
        fetch("/api/admin/build-info", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        getSystemStorageAction(),
      ]);

      if (buildRes) setBuildInfo(buildRes);
      if (storageRes.success) setStorageMetrics(storageRes.data);
      setLastCheck(
        new Date().toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" })
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSystemData();
  }, []);

  return (
    <div className="min-h-screen bg-[#05051A] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242456] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Activity className="w-7 h-7 text-[#2BB673]" />
              <span>Status Sistem &amp; Telemetri Live</span>
            </h1>
            <p className="text-xs text-[#8E97B4] mt-1">
              Data langsung dari ping database Supabase, bucket penyimpanan, dan metadata build aktif.
            </p>
          </div>

          <button
            type="button"
            onClick={loadSystemData}
            disabled={isLoading}
            className="min-h-[42px] px-4 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 text-[#D4AF37] ${isLoading ? "animate-spin" : ""}`} />
            <span>Segarkan {lastCheck ? `(${lastCheck} WIB)` : ""}</span>
          </button>
        </div>

        {/* Auth Guard Status */}
        <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#2BB673]/40 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#2BB673] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Otentikasi Portal Admin (Platform Admin Role Guard)
              </h2>
              <p className="text-xs text-[#8E97B4] mt-0.5">
                Seluruh rute dan Server Action admin diverifikasi ulang terhadap tabel accounts (role = platform_admin).
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[#2BB673]/15 border border-[#2BB673]/40 text-[#2BB673] text-xs font-mono font-bold whitespace-nowrap">
            Aktif
          </span>
        </div>

        {/* Live Database Telemetry */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] block">Ping Supabase DB</span>
            <span className="font-heading text-2xl font-bold text-[#2BB673] mt-1 block">
              {storageMetrics ? `${storageMetrics.dbPingMs} ms` : "-"}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] block">Total Profil</span>
            <span className="font-heading text-2xl font-bold text-white mt-1 block">
              {storageMetrics?.tableCounts?.profiles ?? 0}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] block">Relasi Ekosistem</span>
            <span className="font-heading text-2xl font-bold text-white mt-1 block">
              {storageMetrics?.tableCounts?.relations ?? 0}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] block">Artikel Berita</span>
            <span className="font-heading text-2xl font-bold text-white mt-1 block">
              {storageMetrics?.tableCounts?.articles ?? 0}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] block">Baris Audit Log</span>
            <span className="font-heading text-2xl font-bold text-[#D4AF37] mt-1 block">
              {storageMetrics?.tableCounts?.auditLogs ?? 0}
            </span>
          </div>
        </div>

        {/* Storage Buckets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-3">
              <HardDrive className="w-4 h-4 text-[#FF4D79]" />
              <span>Penyimpanan Bukti Verifikasi (Bucket Privat)</span>
            </div>
            <p className="font-mono text-lg font-bold text-white">
              {storageMetrics?.formattedProofSize || "0 Bytes (0 berkas)"}
            </p>
            <p className="text-xs text-[#8E97B4] mt-1">
              Akses bukti menggunakan signed URL berbatas waktu 60 detik.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-3">
              <FolderArchive className="w-4 h-4 text-[#D4AF37]" />
              <span>Total Storage Supabase</span>
            </div>
            <p className="font-mono text-lg font-bold text-white">
              {storageMetrics?.formattedTotalUsed || "0 Bytes"} / {storageMetrics?.formattedLimit || "10 GB"}
            </p>
            <p className="text-xs text-[#8E97B4] mt-1">
              {storageMetrics?.buckets?.length || 0} bucket terdeteksi pada proyek Supabase.
            </p>
          </div>
        </div>

        {/* Real Build Info */}
        <div className="p-6 rounded-2xl bg-[#0C0C26] border border-[#242456]">
          <h2 className="font-heading text-base font-bold uppercase text-white mb-4 flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-[#FF4D79]" />
            <span>Metadata Build Deployment</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456]">
              <span className="text-[#8E97B4] block">Commit</span>
              <span className="text-[#D4AF37] font-bold">
                {buildInfo?.commitHash ? buildInfo.commitHash.slice(0, 10) : "local"}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456]">
              <span className="text-[#8E97B4] block">Branch</span>
              <span className="text-white font-bold">{buildInfo?.commitBranch || "main"}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456]">
              <span className="text-[#8E97B4] block">Environment</span>
              <span className="text-white font-bold">{buildInfo?.environment || "production"}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456]">
              <span className="text-[#8E97B4] block">Runtime Node</span>
              <span className="text-white font-bold">{buildInfo?.nodeVersion || "-"}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
