"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import {
  ShieldCheck,
  Search,
  ArrowRight,
  ChevronRight,
  QrCode,
  FileCheck2,
} from "lucide-react";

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
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] mb-6"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Validasi Publik</span>
            </nav>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Registri Keaslian ESPORT SUMBAR</span>
            </span>
            <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95]">
              Cek Keaslian ESPORT ID
            </h1>
            <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl mt-4 leading-relaxed">
              Masukkan nomor ESPORT ID, nomor lencana verifikasi, slug profil, atau IGN untuk
              memeriksa keabsahan kartu identitas digital langsung dari pangkalan data resmi.
            </p>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Lookup & Format Guide */}
        <section className="bg-[#F3F0E8] text-[#111216] py-14 sm:py-20 min-h-[55vh]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              {/* Primary Lookup Form */}
              <form
                onSubmit={handleCheck}
                className="pb-12 border-b border-[#111216]/14 flex flex-col gap-4"
              >
                <label
                  htmlFor="verify-esport-id"
                  className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]"
                >
                  Pencarian Registri Kartu &amp; Lencana
                </label>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search
                      className="w-5 h-5 text-[#4E5260] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="verify-esport-id"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Contoh: ESB-PDG-PL-00001, ESP-SB-VER-2026-0001, atau slug..."
                      required
                      className="w-full min-h-[52px] pl-11 pr-4 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#B80D3B] text-sm sm:text-base text-[#111216] placeholder:text-[#4E5260]/70 font-mono outline-none transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-v5-primary min-h-[52px] px-7 text-xs uppercase tracking-wider shrink-0"
                  >
                    <span>Periksa Keaslian</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#4E5260]">
                  Sistem akan menampilkan status verifikasi aktif, entitas terdaftar, wilayah
                  domisili, serta tautan langsung ke kartu publik tanpa membuka data kontak privat.
                </p>
              </form>

              {/* Format Reference Split (Zero Boxes) */}
              <div className="pt-10 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#111216]/14">
                <div className="pb-6 md:pb-0 md:pr-8 flex items-start gap-4">
                  <QrCode className="w-5 h-5 text-[#B80D3B] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#8A6208]">
                      Format Nomor Kartu
                    </span>
                    <p className="font-mono text-base font-bold text-[#111216] mt-1">
                      ESB-PDG-PL-00001
                    </p>
                    <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                      Tercetak di bagian bawah setiap kartu digital Marawa Monolith dan dapat juga
                      dipindai langsung melalui QR Code di sisi belakang kartu.
                    </p>
                  </div>
                </div>

                <div className="pt-6 md:pt-0 md:pl-8 flex items-start gap-4">
                  <FileCheck2
                    className="w-5 h-5 text-[#8A6208] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#8A6208]">
                      Format Lencana Verifikasi
                    </span>
                    <p className="font-mono text-base font-bold text-[#111216] mt-1">
                      ESP-SB-VER-2026-XXXX
                    </p>
                    <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                      Diterbitkan oleh kurator ESPORT SUMBAR setelah dokumen bukti non-KTP lulus
                      telaah satu pintu.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#111216]/14 flex flex-wrap items-center justify-between gap-4">
                <Link
                  href="/verification-standard"
                  className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                >
                  <span>Pelajari Standar Verifikasi Resmi ESPORT SUMBAR</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/explore"
                  className="text-xs font-semibold text-[#4E5260] hover:text-[#111216] transition-colors"
                >
                  Jelajahi Direktori Publik
                </Link>
              </div>
            </RevealBlock>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
