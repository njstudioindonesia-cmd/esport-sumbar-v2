"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ShieldCheck, Search, ArrowRight } from "lucide-react";

export default function VerifyIndexPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12 pb-24 lg:pb-16 flex flex-col justify-center">
        <div className="p-6 sm:p-10 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center flex flex-col items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-[#1D1A12] border border-[#D4AF37]/60 flex items-center justify-center text-[#D4AF37]">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#D4AF37] block mb-1">
              Validasi Publik
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white">
              Cek Keaslian ESPORT ID
            </h1>
            <p className="text-sm text-[#8E97B4] mt-2 max-w-md mx-auto leading-relaxed">
              Masukkan nomor ESPORT ID, slug profil, atau IGN untuk memeriksa keabsahan kartu
              identitas digital di pangkalan data resmi ESPORT SUMBAR.
            </p>
          </div>

          <form onSubmit={handleCheck} className="w-full flex flex-col sm:flex-row gap-2.5 mt-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E97B4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Contoh: ESB-PDG-PL-100001 atau slug profil..."
                required
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#14143A] border border-[#242456] focus:border-[#D91147] text-sm text-white placeholder:text-[#8E97B4] outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <span>Periksa</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <Link
            href="/verification-standard"
            className="text-xs font-semibold text-[#D4AF37] hover:text-white transition-colors mt-2"
          >
            Pelajari Standar Verifikasi Resmi ESPORT SUMBAR →
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
