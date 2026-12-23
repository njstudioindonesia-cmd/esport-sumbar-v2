import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BrandLogo, IssuedBy } from "@/components/brand";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import {
  Database,
  CreditCard,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "Mengenal platform ESPORT SUMBAR, visi ekosistem teknologi data esports Sumatera Barat, dan tata kelola verifikasi mandiri satu pintu.",
  alternates: {
    canonical: "/about",
  },
};

const PILLARS = [
  {
    num: "01",
    title: "Identitas Digital",
    icon: CreditCard,
    desc: "Penerbitan kartu kolektor digital Marawa Monolith (ESPORT ID) dengan nomor registrasi tunggal, QR validasi publik, dan 4 tingkatan material fisik.",
  },
  {
    num: "02",
    title: "Pusat Basis Data",
    icon: Database,
    desc: "Menghubungkan rekam jejak, histori roster, dan afiliasi dua arah antar 8 entitas ekosistem di 19 kota dan kabupaten Sumatera Barat.",
  },
  {
    num: "03",
    title: "Verifikasi Tunggal",
    icon: ShieldCheck,
    desc: "Layanan kurasi bukti non-KTP satu pintu guna memvalidasi atlet, pelatih, tim, Event Organizer, dan institusi pendidikan bebas dari manipulasi data.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="relative overflow-hidden bg-[#0B0C10] border-b border-white/12 py-12 sm:py-18">
          <EditorialBackdrop variant="topo" opacityClass="opacity-[0.20]" />
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#C4C8D4] mb-8 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Tentang Kami</span>
            </nav>

            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-4">
                <BrandLogo variant="lockup" size="md" withLink={false} />
                <IssuedBy variant="badge" />
              </div>

              <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] leading-[0.95] max-w-4xl mt-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                Pusat Data &amp; Identitas Esport{" "}
                <span className="text-[#FF4D79]">Sumatera Barat</span>
              </h1>

              <p className="text-sm sm:text-base text-[#C4C8D4] max-w-2xl leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Membangun fondasi digital yang mandiri, transparan, dan terhubung bagi seluruh
                atlet, pelatih, tim, event organizer, komunitas, venue, kampus, dan sekolah di 19
                Kota dan Kabupaten Ranah Minang.
              </p>

              {/* Divided Hairline Metric Strip */}
              <div className="mt-4 pt-6 border-t border-white/12 grid grid-cols-3 divide-x divide-white/12 max-w-xl">
                <div className="pr-5">
                  <span className="font-heading text-3xl sm:text-4xl font-black text-[#F7F6F2] tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                    8
                  </span>
                  <span className="block font-mono text-[11px] uppercase tracking-wider text-[#C4C8D4] mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    Entitas Ekosistem
                  </span>
                </div>
                <div className="px-5">
                  <span className="font-heading text-3xl sm:text-4xl font-black text-[#D8A93A] tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                    19
                  </span>
                  <span className="block font-mono text-[11px] uppercase tracking-wider text-[#C4C8D4] mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    Kota &amp; Kabupaten
                  </span>
                </div>
                <div className="pl-5">
                  <span className="font-heading text-3xl sm:text-4xl font-black text-[#F7F6F2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                    ESBR
                  </span>
                  <span className="block font-mono text-[11px] uppercase tracking-wider text-[#C4C8D4] mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    Rating Terbuka
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Story & 3 Pillars */}
        <section className="bg-[#F3F0E8] text-[#111216] py-14 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-16">
            {/* Siapa Kami (Asymmetric Editorial Split) */}
            <RevealBlock>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-14 border-b border-[#111216]/14">
                <div className="md:col-span-4">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                    Profil Platform
                  </span>
                  <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#111216] mt-1">
                    Siapa Kami
                  </h2>
                </div>
                <div className="md:col-span-8 space-y-4 text-sm sm:text-base text-[#4E5260] leading-relaxed">
                  <p>
                    <strong className="text-[#111216]">ESPORT SUMBAR</strong> adalah platform
                    teknologi dan pangkalan data esport independen yang berdiri pada tahun 2026
                    untuk menata rekam jejak ekosistem kompetitif Sumatera Barat secara terbuka.
                  </p>
                  <p>
                    Kami menghadirkan kartu atlet digital (ESPORT ID), direktori ekosistem 8
                    entitas termasuk Event Organizer, sistem rating analitik ESBR yang menghubungkan
                    Atlet, Tim, dan Pelatih, serta verifikasi satu pintu yang menghormati
                    perlindungan data pribadi (UU PDP No. 27/2022).
                  </p>
                </div>
              </div>
            </RevealBlock>

            {/* Tiga Pilar Utama (Open 3-Column Hairline Split, Zero Cards) */}
            <RevealBlock delay={0.08}>
              <div>
                <div className="pb-6 border-b-2 border-[#111216] mb-8">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                    Fokus Pengembangan
                  </span>
                  <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#111216] mt-1">
                    Tiga Pilar Utama
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#111216]/14">
                  {PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    return (
                      <div
                        key={pillar.num}
                        className="py-6 md:py-0 md:px-7 first:md:pl-0 last:md:pr-0 flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-heading text-4xl font-black text-[#B80D3B] tabular-nums">
                            {pillar.num}
                          </span>
                          <Icon className="w-5 h-5 text-[#111216]" aria-hidden="true" />
                        </div>
                        <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                          {pillar.title}
                        </h3>
                        <p className="text-sm text-[#4E5260] leading-relaxed">{pillar.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </RevealBlock>

            {/* Prinsip Tata Kelola */}
            <RevealBlock delay={0.12}>
              <div className="pt-12 border-t border-[#111216]/14 grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-4">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                    Komitmen Operasional
                  </span>
                  <h2 className="font-heading text-3xl font-black uppercase text-[#111216] mt-1">
                    Prinsip Tata Kelola
                  </h2>
                </div>
                <div className="md:col-span-8 divide-y divide-[#111216]/14 border-y border-[#111216]/14">
                  {[
                    {
                      label: "Minimisasi Data Non-KTP",
                      text: "Platform tidak mengumpulkan NIK atau foto KTP. Dokumen bukti disimpan privat dengan URL bertanda tangan berdurasi singkat.",
                    },
                    {
                      label: "Validasi Ekosistem Dua Arah",
                      text: "Setiap hubungan antara atlet, tim, pelatih, komunitas, dan lembaga pendidikan wajib disetujui kedua belah pihak.",
                    },
                    {
                      label: "Transparansi Rating ESBR",
                      text: "Setiap kenaikan atau penurunan OVR berasal dari hasil pertandingan turnamen ber-rating dengan rumus terbuka di halaman Aturan Rating.",
                    },
                  ].map((item) => (
                    <div key={item.label} className="py-4">
                      <h3 className="font-heading text-lg font-black uppercase text-[#111216]">
                        {item.label}
                      </h3>
                      <p className="text-sm text-[#4E5260] mt-1 leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Band 3: Graphite Collaboration CTA */}
        <section className="bg-[#13151C] border-t border-white/12 py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Bergabung Bersama Kami
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-1">
                Mari Berkolaborasi Membangun Ekosistem
              </h2>
              <p className="text-sm text-[#A8ABB6] max-w-xl mt-2 leading-relaxed">
                Daftarkan diri, tim, event organizer, komunitas, venue, atau institusi pendidikan
                Anda untuk menjadi bagian dari peta data esport Sumatera Barat, atau hubungi email
                resmi{" "}
                <a
                  href={BRAND_CONTACT.emailHref}
                  className="text-[#D8A93A] hover:text-[#F7F6F2] underline underline-offset-2 font-semibold"
                >
                  {BRAND_CONTACT.email}
                </a>
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/register" className="btn-v5-primary text-xs uppercase tracking-wider">
                <span>Mulai Pendaftaran</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact"
                className="btn-v5-outline-dark text-xs uppercase tracking-wider"
              >
                Hubungi Tim Kami
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
