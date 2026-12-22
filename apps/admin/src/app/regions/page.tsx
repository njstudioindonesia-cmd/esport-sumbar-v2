"use client";

import React, { useEffect, useState } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { MapPin, Loader2 } from "lucide-react";
import { getRegionsAdminAction } from "@/app/actions/modules";
import { getAdminCache, setAdminCache } from "@/lib/cache/client-cache";

interface RegionStatRow {
  id: string;
  code: string;
  name: string;
  type: string;
  totalProfiles: number;
  verifiedProfiles: number;
  totalTeams: number;
}

export default function AdminRegionsPage() {
  const [regions, setRegions] = useState<RegionStatRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cacheKey = "admin:regions:list";
    const cached = getAdminCache<RegionStatRow[]>(cacheKey);
    if (cached) {
      setRegions(cached);
      setLoading(false);
    }
    getRegionsAdminAction().then((res) => {
      if (res.success) {
        setRegions(res.regions);
        setAdminCache(cacheKey, res.regions);
      }
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="border-b border-white/[0.09] pb-5">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
            <MapPin className="w-7 h-7 text-[#FF4D79]" />
            <span>19 Wilayah Sumatera Barat (Live)</span>
          </h1>
          <p className="text-xs text-[#8B8F9C] mt-1">
            Statistik pendaftaran profil, lencana terverifikasi, dan tim aktif secara langsung dari Supabase.
          </p>
        </div>

        <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] overflow-x-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8B8F9C]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memuat data 19 kota/kabupaten...</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-[#1C1F29] border-b border-white/[0.09] text-[#A8ABB6] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">Kode</th>
                  <th className="py-3.5 px-4">Kota / Kabupaten</th>
                  <th className="py-3.5 px-4">Jenis</th>
                  <th className="py-3.5 px-4">Total Profil</th>
                  <th className="py-3.5 px-4">Terverifikasi</th>
                  <th className="py-3.5 px-4">Tim Aktif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {regions.map((r) => (
                  <tr key={r.code} className="hover:bg-[#1C1F29]/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#D8A93A]">{r.code}</td>
                    <td className="py-3.5 px-4 font-semibold text-white">{r.name}</td>
                    <td className="py-3.5 px-4 text-[#8B8F9C] capitalize">{r.type}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      {r.totalProfiles}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#2BB673]">
                      {r.verifiedProfiles}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#A8ABB6]">{r.totalTeams}</td>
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
