"use client";

import React, { useEffect, useState } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { MapPin, Loader2 } from "lucide-react";
import { getRegionsAdminAction } from "@/app/actions/modules";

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
    getRegionsAdminAction().then((res) => {
      if (res.success) setRegions(res.regions);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#05051A] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="border-b border-[#242456] pb-5">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
            <MapPin className="w-7 h-7 text-[#FF4D79]" />
            <span>19 Wilayah Sumatera Barat (Live)</span>
          </h1>
          <p className="text-xs text-[#8E97B4] mt-1">
            Statistik pendaftaran profil, lencana terverifikasi, dan tim aktif secara langsung dari Supabase.
          </p>
        </div>

        <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-x-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8E97B4]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memuat data 19 kota/kabupaten...</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-[#14143A] border-b border-[#242456] text-[#C8CEEA] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">Kode</th>
                  <th className="py-3.5 px-4">Kota / Kabupaten</th>
                  <th className="py-3.5 px-4">Jenis</th>
                  <th className="py-3.5 px-4">Total Profil</th>
                  <th className="py-3.5 px-4">Terverifikasi</th>
                  <th className="py-3.5 px-4">Tim Aktif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242456]">
                {regions.map((r) => (
                  <tr key={r.code} className="hover:bg-[#14143A]/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#D4AF37]">{r.code}</td>
                    <td className="py-3.5 px-4 font-semibold text-white">{r.name}</td>
                    <td className="py-3.5 px-4 text-[#8E97B4] capitalize">{r.type}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      {r.totalProfiles}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#2BB673]">
                      {r.verifiedProfiles}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#C8CEEA]">{r.totalTeams}</td>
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
