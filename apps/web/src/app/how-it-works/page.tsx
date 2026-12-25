"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";

const JOURNEY_STAGES = [
  {
    num: "01",
    kicker: "Langkah Pertama",
    title: "Daftar & Pilih Peran",
    summary:
      "Buat satu akun untuk profil pribadi (Atlet atau Pelatih) sekaligus kelola profil organisasi sebagai pengurus.",
    bullets: [
      "Maksimal 1 profil pribadi per akun demi keaslian identitas.",
      "Bebas membuat dan mengelola Tim, EO, Komunitas, Venue, Kampus, atau Sekolah.",
      "Pilih domisili dari 19 Kota/Kabupaten Sumatera Barat dan game utama.",
    ],
    primaryCta: { label: "Daftar Akun", href: "/register" },
    secondaryCta: { label: "Buka Onboarding", href: "/onboarding" },
  },
  {
    num: "02",
    kicker: "Identitas & Kurasi",
    title: "Terbitkan Kartu & Verifikasi",
    summary:
      "Lengkapi profil untuk langsung menerbitkan kartu Marawa Monolith 5:7 dengan ESPORT ID dan QR publik.",
    bullets: [
      "Unggah bukti non-KTP: tangkapan layar IGN/UID, surat tim, atau bukti lembaga.",
      "Kurator meninjau berkas satu pintu untuk lencana ESP-SB-VER-YYYY-XXXX.",
      "Status Terverifikasi Emas membuka akses Tier Elite 24K Gold dan Legend Carbon.",
    ],
    primaryCta: { label: "Standar Verifikasi", href: "/verification-standard" },
    secondaryCta: { label: "Cek ESPORT ID", href: "/verify" },
  },
  {
    num: "03",
    kicker: "Jaringan Terhubung",
    title: "Hubungkan ke Ekosistem 8 Entitas",
    summary:
      "Tautkan profil Anda ke Tim, Pelatih, Komunitas, Venue, Kampus, Sekolah, dan EO dengan persetujuan dua arah.",
    bullets: [
      "Setiap gabung roster atau undangan tim butuh konfirmasi kedua pihak.",
      "Afiliasi aktif tampil otomatis di sisi belakang kartu dan direktori.",
      "Rating Tim mengikuti kekuatan roster, dan Rating Pelatih terhubung ke atlet asuhan.",
    ],
    primaryCta: { label: "Direktori 8 Entitas", href: "/explore" },
    secondaryCta: { label: "Hub Ekosistem", href: "/me/ecosystem" },
  },
  {
    num: "04",
    kicker: "Kompetisi & Rating",
    title: "Ikut Turnamen & Naikkan OVR",
    summary:
      "Ikuti turnamen resmi dari EO terverifikasi untuk memperbarui poin ESBR dan 6 atribut kartu.",
    bullets: [
      "Bobot turnamen transparan dari Tier 1 (Provinsi) hingga Tier 4 (Komunitas).",
      "Enam atribut (MEC, IMP, OBJ, CON, EXP, TWR) membentuk OVR 40 sampai 99.",
      "Klasemen Atlet, Tim, dan Pelatih diperbarui langsung di papan peringkat.",
    ],
    primaryCta: { label: "Jadwal Turnamen", href: "/tournaments" },
    secondaryCta: { label: "Aturan Rating ESBR", href: "/rating-rules" },
  },
];

const FAQS = [
  {
    q: "Apakah data pribadi atlet terlindungi di platform ini?",
    a: "ESPORT SUMBAR menerapkan minimisasi data sesuai UU PDP No. 27/2022. Platform tidak meminta KTP atau NIK, dan kontak pribadi tidak dipublikasikan.",
  },
  {
    q: "Bagaimana perlindungan bagi atlet di bawah 18 tahun?",
    a: "Pendaftar di bawah 18 tahun wajib menyertakan persetujuan orang tua atau wali. Foto dan kontak disembunyikan secara bawaan, dan profil sekolah hanya menampilkan angka agregat.",
  },
  {
    q: "Apa perbedaan Tier Material Kartu dengan Lencana Verifikasi?",
    a: "Tier Material Kartu (Bronze, Silver, 24K Gold, Legend Carbon) mencerminkan progres kompetitif dan OVR. Lencana Verifikasi Emas menandakan keabsahan identitas dari kurator.",
  },
  {
    q: "Bagaimana proses verifikasi lencana berlangsung?",
    a: "Verifikasi berjalan satu pintu di bawah tim kurator. Unggah tangkapan layar akun game atau bukti organisasi tanpa KTP melalui menu Verifikasi Profil.",
  },
  {
    q: "Berapa lama masa berlaku lencana verifikasi?",
    a: "Lencana verifikasi berlaku 12 bulan sejak diterbitkan dan dapat diperbarui sebelum masa aktif berakhir.",
  },
];

export default function HowItWorksPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-6 sm:py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] mb-4 sm:mb-6"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Cara Kerja</span>
            </nav>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Panduan Alur Pengguna</span>
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1.5 leading-[0.95]">
              4 Tahap Perjalanan Ekosistem
            </h1>
            <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl mt-3 leading-relaxed">
              Empat langkah dari daftar akun hingga naik peringkat turnamen Sumatera Barat.
            </p>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone 4-Stage End-to-End Editorial Journey */}
        <section className="bg-[#F3F0E8] text-[#111216] py-8 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="pb-4 sm:pb-6 border-b-2 border-[#111216] flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                  Alur End-to-End
                </span>
                <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#111216] mt-1">
                  Cara Kerja Kartu Digital &amp; Rating ESBR
                </h2>
              </div>
              <span className="font-mono text-xs uppercase text-[#4E5260]">
                4 Tahap Terintegrasi
              </span>
            </div>

            <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
              {JOURNEY_STAGES.map((stage, idx) => (
                <RevealBlock key={stage.num} delay={idx * 0.05}>
                  <article className="py-7 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start">
                    <div className="md:col-span-4 flex flex-col gap-1.5">
                      <span className="font-heading text-5xl sm:text-7xl font-black text-[#B80D3B] leading-none tabular-nums">
                        {stage.num}
                      </span>
                      <span className="font-mono text-xs uppercase tracking-widest text-[#8A6208] font-bold mt-0.5">
                        {stage.kicker}
                      </span>
                      <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] leading-tight">
                        {stage.title}
                      </h3>
                    </div>

                    <div className="md:col-span-8 flex flex-col gap-4">
                      <p className="text-sm sm:text-base text-[#111216] leading-relaxed font-medium">
                        {stage.summary}
                      </p>

                      <ul className="space-y-2">
                        {stage.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-2.5 text-sm text-[#4E5260] leading-relaxed"
                          >
                            <CheckCircle2
                              className="w-4 h-4 text-[#B80D3B] shrink-0 mt-1"
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-wrap items-center gap-3.5 pt-1">
                        <Link
                          href={stage.primaryCta.href}
                          className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                        >
                          <span>{stage.primaryCta.label}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                        <span className="text-[#111216]/25">/</span>
                        <Link
                          href={stage.secondaryCta.href}
                          className="text-xs font-semibold text-[#4E5260] hover:text-[#111216] transition-colors"
                        >
                          {stage.secondaryCta.label}
                        </Link>
                      </div>
                    </div>
                  </article>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* Band 3: Warm Chalk Hairline FAQ Accordion */}
        <section className="bg-[#FAF9F5] text-[#111216] border-t border-[#111216]/14 py-8 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 sm:pb-6 border-b-2 border-[#111216]">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                    Ringkasan FAQ
                  </span>
                  <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#111216] mt-1">
                    Pertanyaan yang Sering Diajukan
                  </h2>
                </div>
                <Link
                  href="/faq"
                  className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                >
                  <span>Buka Semua FAQ</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full py-4 sm:py-5 text-left flex items-center justify-between gap-4 sm:gap-6 hover:text-[#B80D3B] transition-colors cursor-pointer"
                      >
                        <div className="flex items-baseline gap-3.5 sm:gap-4">
                          <span className="font-mono text-xs font-bold text-[#8A6208] tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-heading text-lg sm:text-2xl font-bold text-[#111216] leading-snug">
                            {faq.q}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-[#111216] shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#B80D3B]" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isOpen && (
                        <div className="pb-5 pl-7 sm:pl-10 pr-2 sm:pr-4 text-sm sm:text-base text-[#4E5260] leading-relaxed max-w-3xl">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Band 4: Graphite Direct Launch Band */}
        <section className="bg-[#13151C] border-t border-white/12 py-10 sm:py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Siap Memulai?
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-1">
                Terbitkan Kartu Digital ESPORT ID Anda
              </h2>
              <p className="text-sm text-[#A8ABB6] mt-2 max-w-xl">
                Gratis untuk seluruh atlet, pelatih, tim, EO, komunitas, venue, kampus, dan sekolah
                di Sumatera Barat.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/register" className="btn-v5-primary text-xs uppercase tracking-wider">
                <span>Daftarkan Kartu Anda</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/explore"
                className="btn-v5-outline-dark text-xs uppercase tracking-wider"
              >
                Jelajahi Ekosistem
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
