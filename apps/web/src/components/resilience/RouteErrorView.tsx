"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

export function RouteErrorView({
  routeName,
  error,
  reset,
}: {
  routeName: string;
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(`[RouteError:${routeName}]`, error);
  }, [routeName, error]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#14161D] border border-white/12 p-7 text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#D91147]/15 border border-[#D91147]/40 flex items-center justify-center text-[#FF4D79]">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D8A93A]">
            Isolasi Gangguan · {routeName}
          </p>
          <h1 className="font-heading text-2xl font-black uppercase text-white">
            Halaman {routeName} Sedang Terkendala
          </h1>
          <p className="text-xs text-[#A8ABB6] leading-relaxed">
            Gangguan terisolasi khusus pada halaman ini. Bagian lain di ESPORT SUMBAR tetap berjalan normal.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[40px] px-4 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Coba Muat Ulang</span>
          </button>
          <Link
            href="/"
            className="min-h-[40px] px-4 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/14 text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
