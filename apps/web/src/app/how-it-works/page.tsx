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
      "Buat satu akun ESPORT SUMBAR untuk mengelola profil pribadi Anda (Atlet atau Pelatih) sekaligus mendaftarkan atau ikut mengelola profil organisasi sebagai Co-Manager.",
    bullets: [
      "Satu akun memiliki maksimal 1 profil pribadi demi keaslian identitas atlet dan pelatih.",
      "Tetap dapat membuat dan mengelola profil Tim, Event Organizer, Komunitas, Venue, Kampus, dan Sekolah.",
      "Pilih domisili dari 19 Kota/Kabupaten Sumatera Barat dan cabang game kompetitif utama.",
    ],
    primaryCta: { label: "Daftar Akun Sekarang", href: "/register" },
    secondaryCta: { label: "Buka Alur Onboarding", href: "/onboarding" },
  },
  {
    num: "02",
    kicker: "Identitas & Kurasi",
    title: "Terbitkan Kartu & Verifikasi",
    summary:
      "Selesaikan data profil untuk langsung menerbitkan kartu kolektor Marawa Monolith 5:7 dengan nomor ESPORT ID dan QR verifikasi publik, lalu ajukan verifikasi satu pintu.",
    bullets: [
      "Unggah bukti non-KTP: tangkapan layar IGN/UID in-game, surat tugas tim, atau dokumen institusi.",
      "Tim kurator ESPORT SUMBAR meninjau berkas secara terpadu untuk menerbitkan lencana ESP-SB-VER-YYYY-XXXX.",
      "Status Terverifikasi Emas menjadi syarat membuka kenaikan material kartu ke Tier Elite 24K Gold dan Legend Carbon.",
    ],
    primaryCta: { label: "Pelajari Standar Verifikasi", href: "/verification-standard" },
    secondaryCta: { label: "Cek Keaslian ESPORT ID", href: "/verify" },
  },
  {
    num: "03",
    kicker: "Jaringan Terhubung",
    title: "Hubungkan ke Ekosistem 8 Entitas",
    summary:
      "Bangun rekam jejak karier secara transparan dengan menghubungkan profil Anda ke Tim, Pelatih, Komunitas, Venue, Kampus, Sekolah, dan Event Organizer melalui persetujuan dua arah.",
    bullets: [
      "Setiap pengajuan gabung roster atau undangan tim memerlukan konfirmasi kedua belah pihak.",
      "Afiliasi aktif tampil otomatis di sisi belakang kartu digital dan direktori publik.",
      "Rating Tim diturunkan dari kekuatan roster aktif, dan Rating Pelatih terhubung ke progres atlet asuhan.",
    ],
    primaryCta: { label: "Jelajahi Direktori 8 Entitas", href: "/explore" },
    secondaryCta: { label: "Buka Hub Ekosistem", href: "/me/ecosystem" },
  },
  {
    num: "04",
    kicker: "Kompetisi & Rating",
    title: "Ikut Turnamen & Naikkan OVR",
    summary:
      "Daftarkan diri atau tim ke turnamen resmi yang digelar Event Organizer terverifikasi. Setiap pertandingan ber-rating mengalkulasi ulang ESBR Points dan 6 atribut kartu Anda.",
    bullets: [
      "Klasifikasi bobot turnamen transparan dari Tier 1 (Kejuaraan Provinsi) hingga Tier 4 (Komunitas).",
      "Enam atribut terukur (MEC, IMP, OBJ, CON, EXP, TWR) membentuk nilai OVR 40 sampai 99.",
      "Posisi klasemen Atlet, Tim, dan Pelatih diperbarui langsung di papan peringkat Sumatera Barat.",
    ],
    primaryCta: { label: "Lihat Jadwal Turnamen", href: "/tournaments" },
    secondaryCta: { label: "Baca Aturan Rating ESBR", href: "/rating-rules" },
  },
];

const FAQS = [
  {
    q: "Apakah data pribadi atlet terlindungi di platform ini?",
    a: "ESPORT SUMBAR menerapkan prinsip minimisasi data sesuai UU PDP No. 27/2022. Platform tidak pernah meminta KTP atau NIK, sedangkan kontak pribadi tersimpan privat dan tidak dipublikasikan.",
  },
  {
    q: "Bagaimana perlindungan bagi atlet di bawah 18 tahun?",
    a: "Pendaftar di bawah 18 tahun wajib menyertakan persetujuan orang tua atau wali. Foto profil publik dan kontak disembunyikan secara bawaan pada halaman publik serta profil sekolah hanya menampilkan angka agregat.",
  },
  {
    q: "Apa perbedaan Tier Material Kartu dengan Lencana Verifikasi?",
    a: "Empat Tier Material Kartu (Rookie Bronze, Contender Silver, Elite 24K Gold, Legend Carbon) mencerminkan progres kompetitif dan rating OVR. Lencana Verifikasi Emas adalah tanda keabsahan identitas hasil telaah kurator ESPORT SUMBAR.",
  },
  {
    q: "Bagaimana proses verifikasi lencana berlangsung?",
    a: "Verifikasi berjalan satu pintu langsung di bawah tim kurator ESPORT SUMBAR. Cukup unggah tangkapan layar akun game atau bukti organisasi tanpa KTP melalui menu Verifikasi Profil.",
  },
  {
    q: "Berapa lama masa berlaku lencana verifikasi?",
    a: "Lencana verifikasi berlaku selama 12 bulan sejak tanggal penerbitan dan dapat diperbarui sebelum masa aktif berakhir agar status rating serta hak turnamen tetap berjalan.",
  },
];

export default function HowItWorksPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] mb-6"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Cara Kerja</span>
            </nav>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Panduan Alur Pengguna ESPORT SUMBAR</span>
            </span>
            <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95]">
              4 Tahap Perjalanan Ekosistem
            </h1>
            <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl mt-4 leading-relaxed">
              Dari pendaftaran akun pertama, penerbitan kartu Marawa Monolith dan verifikasi satu
              pintu, hingga terhubung ke 8 entitas dan naik peringkat di turnamen resmi Sumatera
              Barat.
            </p>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone 4-Stage End-to-End Editorial Journey */}
        <section className="bg-[#F3F0E8] text-[#111216] py-14 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="pb-6 border-b-2 border-[#111216] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                  Alur Terstruktur End-to-End
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#111216] mt-1">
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
                  <article className="py-10 sm:py-12 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-start">
                    <div className="md:col-span-4 flex flex-col gap-2">
                      <span className="font-heading text-6xl sm:text-7xl font-black text-[#B80D3B] leading-none tabular-nums">
                        {stage.num}
                      </span>
                      <span className="font-mono text-xs uppercase tracking-widest text-[#8A6208] font-bold mt-1">
                        {stage.kicker}
                      </span>
                      <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] leading-tight">
                        {stage.title}
                      </h3>
                    </div>

                    <div className="md:col-span-8 flex flex-col gap-5">
                      <p className="text-sm sm:text-base text-[#111216] leading-relaxed font-medium">
                        {stage.summary}
                      </p>

                      <ul className="space-y-2.5">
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

                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <Link
                          href={stage.primaryCta.href}
                          className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                        >
                          <span>{stage.primaryCta.label}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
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
        <section className="bg-[#FAF9F5] text-[#111216] border-t border-[#111216]/14 py-14 sm:py-18">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b-2 border-[#111216]">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                    Ringkasan Tanya Jawab
                  </span>
                  <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#111216] mt-1">
                    Pertanyaan yang Sering Diajukan
                  </h2>
                </div>
                <Link
                  href="/faq"
                  className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                >
                  <span>Buka Semua FAQ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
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
                        className="w-full py-5 text-left flex items-center justify-between gap-6 hover:text-[#B80D3B] transition-colors cursor-pointer"
                      >
                        <div className="flex items-baseline gap-4">
                          <span className="font-mono text-xs font-bold text-[#8A6208] tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-heading text-xl sm:text-2xl font-bold text-[#111216] leading-snug">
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
                        <div className="pb-6 pl-8 sm:pl-10 pr-4 text-sm sm:text-base text-[#4E5260] leading-relaxed max-w-3xl">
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
        <section className="bg-[#13151C] border-t border-white/12 py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Siap Memulai?
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-1">
                Terbitkan Kartu Digital ESPORT ID Anda Hari Ini
              </h2>
              <p className="text-sm text-[#A8ABB6] mt-2 max-w-xl">
                Pendaftaran terbuka gratis bagi seluruh atlet, pelatih, tim, EO, komunitas, venue,
                kampus, dan sekolah di Sumatera Barat.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/register" className="btn-v5-primary text-xs uppercase tracking-wider">
                <span>Daftarkan Kartu Anda</span>
                <ArrowRight className="w-4 h-4" />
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
