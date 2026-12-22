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
import { getAdminCache, setAdminCache } from "@/lib/cache/client-cache";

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

  const loadSystemData = async (force = false) => {
    const cacheKey = "admin:system:telemetry";
    const cached = !force
      ? getAdminCache<{ buildInfo: BuildInfo | null; storageMetrics: SystemStorageMetrics | null; lastCheck: string }>(
          cacheKey
        )
      : null;
    if (cached) {
      setBuildInfo(cached.buildInfo);
      setStorageMetrics(cached.storageMetrics);
      setLastCheck(cached.lastCheck);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    try {
      const [buildRes, storageRes] = await Promise.all([
        fetch("/api/admin/build-info", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        getSystemStorageAction(),
      ]);

      const nextBuild = buildRes || null;
      const nextStorage = storageRes.success ? storageRes.data : null;
      const nowWib = new Date().toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" });
      if (nextBuild) setBuildInfo(nextBuild);
      if (nextStorage) setStorageMetrics(nextStorage);
      setLastCheck(nowWib);
      setAdminCache(cacheKey, {
        buildInfo: nextBuild,
        storageMetrics: nextStorage,
        lastCheck: nowWib,
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSystemData(false);
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 sm:py-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Activity className="w-7 h-7 text-[#2BB673]" />
              <span>Status Sistem &amp; Telemetri Live</span>
            </h1>
            <p className="text-xs text-[#8B8F9C] mt-1">
              Data langsung dari ping database Supabase, bucket penyimpanan, dan metadata build aktif.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadSystemData(true)}
            disabled={isLoading}
            className="min-h-[42px] px-4 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/[0.09] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 text-[#D8A93A] ${isLoading ? "animate-spin" : ""}`} />
            <span>Segarkan {lastCheck ? `(${lastCheck} WIB)` : ""}</span>
          </button>
        </div>

        {/* Auth Guard Status */}
        <div className="p-5 rounded-2xl bg-[#14161D] border border-[#2BB673]/40 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#2BB673] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Otentikasi Portal Admin (Platform Admin Role Guard)
              </h2>
              <p className="text-xs text-[#8B8F9C] mt-0.5">
                Seluruh rute dan Server Action admin diverifikasi ulang terhadap tabel accounts (role = platform_admin).
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[#2BB673]/15 border border-[#2BB673]/40 text-[#2BB673] text-xs font-mono font-bold whitespace-nowrap">
            Aktif
          </span>
        </div>

        {/* Live Database Telemetry (Anti-Box Divided Editorial Strip) */}
        <div className="grid grid-cols-2 lg:grid-cols-5 border-y border-white/[0.09] bg-[#111319] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
          <div className="p-5">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B8F9C] block">Ping Supabase DB</span>
            <span className="font-display text-3xl font-extrabold text-[#2BB673] tabular-nums mt-1.5 block">
              {storageMetrics ? `${storageMetrics.dbPingMs} ms` : "-"}
            </span>
          </div>
          <div className="p-5">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B8F9C] block">Total Profil</span>
            <span className="font-display text-3xl font-extrabold text-[#F7F6F2] tabular-nums mt-1.5 block">
              {storageMetrics?.tableCounts?.profiles ?? 0}
            </span>
          </div>
          <div className="p-5">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B8F9C] block">Relasi Ekosistem</span>
            <span className="font-display text-3xl font-extrabold text-[#F7F6F2] tabular-nums mt-1.5 block">
              {storageMetrics?.tableCounts?.relations ?? 0}
            </span>
          </div>
          <div className="p-5">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B8F9C] block">Artikel Berita</span>
            <span className="font-display text-3xl font-extrabold text-[#F7F6F2] tabular-nums mt-1.5 block">
              {storageMetrics?.tableCounts?.articles ?? 0}
            </span>
          </div>
          <div className="p-5 col-span-2 lg:col-span-1">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B8F9C] block">Baris Audit Log</span>
            <span className="font-display text-3xl font-extrabold text-[#D8A93A] tabular-nums mt-1.5 block">
              {storageMetrics?.tableCounts?.auditLogs ?? 0}
            </span>
          </div>
        </div>

        {/* Storage Buckets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[#14161D] border border-white/[0.09]">
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-3">
              <HardDrive className="w-4 h-4 text-[#FF4D79]" />
              <span>Penyimpanan Bukti Verifikasi (Bucket Privat)</span>
            </div>
            <p className="font-mono text-lg font-bold text-white">
              {storageMetrics?.formattedProofSize || "0 Bytes (0 berkas)"}
            </p>
            <p className="text-xs text-[#8B8F9C] mt-1">
              Akses bukti menggunakan signed URL berbatas waktu 60 detik.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#14161D] border border-white/[0.09]">
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-3">
              <FolderArchive className="w-4 h-4 text-[#D8A93A]" />
              <span>Total Storage Supabase</span>
            </div>
            <p className="font-mono text-lg font-bold text-white">
              {storageMetrics?.formattedTotalUsed || "0 Bytes"} / {storageMetrics?.formattedLimit || "10 GB"}
            </p>
            <p className="text-xs text-[#8B8F9C] mt-1">
              {storageMetrics?.buckets?.length || 0} bucket terdeteksi pada proyek Supabase.
            </p>
          </div>
        </div>

        {/* Real Build Info */}
        <div className="p-6 rounded-2xl bg-[#14161D] border border-white/[0.09]">
          <h2 className="font-heading text-base font-bold uppercase text-white mb-4 flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-[#FF4D79]" />
            <span>Metadata Build Deployment</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-[#1C1F29] border border-white/[0.09]">
              <span className="text-[#8B8F9C] block">Commit</span>
              <span className="text-[#D8A93A] font-bold">
                {buildInfo?.commitHash ? buildInfo.commitHash.slice(0, 10) : "local"}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#1C1F29] border border-white/[0.09]">
              <span className="text-[#8B8F9C] block">Branch</span>
              <span className="text-white font-bold">{buildInfo?.commitBranch || "main"}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#1C1F29] border border-white/[0.09]">
              <span className="text-[#8B8F9C] block">Environment</span>
              <span className="text-white font-bold">{buildInfo?.environment || "production"}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#1C1F29] border border-white/[0.09]">
              <span className="text-[#8B8F9C] block">Runtime Node</span>
              <span className="text-white font-bold">{buildInfo?.nodeVersion || "-"}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
