import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export const metadata: Metadata = {
  title: "Kebijakan Privasi (UU PDP)",
  description:
    "Kebijakan perlindungan data pribadi dan tata kelola informasi pengguna platform ESPORT SUMBAR sesuai Undang-Undang Perlindungan Data Pribadi No. 27/2022.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Kebijakan Privasi & Perlindungan Data (UU PDP)",
    description:
      "Tata kelola perlindungan data pribadi, minimisasi data non-KTP, dan perlindungan atlet di bawah 18 tahun di ESPORT SUMBAR.",
    url: "/privacy",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kebijakan Privasi & Perlindungan Data (UU PDP)",
    description:
      "Kebijakan perlindungan data pribadi platform ESPORT SUMBAR sesuai UU PDP No. 27/2022.",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Arena Obsidian Editorial Masthead */}
        <section className="relative overflow-hidden bg-[#0B0C10] border-b border-white/10 py-12 sm:py-16">
          <EditorialBackdrop variant="topo" opacityClass="opacity-[0.19]" />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#A8ABB6] mb-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              <Link href="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Kebijakan Privasi</span>
            </nav>

            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Tata Kelola Pelindungan Data Pribadi
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.98] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              Kebijakan Privasi &amp; Perlindungan Data
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#D4D7E0] mt-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <span>Pengendali Data: ESPORT SUMBAR</span>
              <span>/</span>
              <span>UU PDP No. 27 Tahun 2022</span>
              <span>/</span>
              <span>Berlaku sejak 2026</span>
            </div>
          </div>
        </section>

        {/* Warm Editorial Chalk Reading Band */}
        <section className="bg-[#FAF9F5] text-[#111216] py-14 sm:py-18">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 divide-y divide-[#111216]/14 text-sm sm:text-base leading-relaxed">
            <article className="pb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">01</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Pengendali Data &amp; Landasan Hukum
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  Platform teknologi dan pangkalan data <strong className="text-[#111216]">ESPORT SUMBAR</strong>{" "}
                  dimiliki dan dikendalikan secara mandiri oleh entitas <strong className="text-[#111216]">ESPORT SUMBAR</strong>{" "}
                  sebagai Pengendali Data Pribadi Tunggal sesuai ketentuan{" "}
                  <strong className="text-[#111216]">
                    Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Perlindungan Data
                    Pribadi (UU PDP)
                  </strong>
                  .
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">02</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Tata Kelola Mandiri &amp; Kerahasiaan
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-3">
                <p>
                  ESPORT SUMBAR adalah operator dan pemverifikasi tunggal atas pangkalan data
                  platform.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    Sistem tidak menyalin, memperjualbelikan, atau mendistribusikan data pribadi
                    pengguna kepada pihak ketiga tanpa persetujuan eksplisit.
                  </li>
                  <li>
                    Verifikasi keabsahan profil dilakukan langsung satu pintu oleh tim verifikasi
                    internal ESPORT SUMBAR.
                  </li>
                  <li>
                    Dokumen pendukung pengajuan (bukti akun in-game, piagam kejuaraan) diakses
                    melalui tautan aman dengan masa kedaluwarsa singkat (signed URL).
                  </li>
                </ul>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">03</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Minimisasi Data
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-3">
                <p>
                  Sesuai prinsip minimisasi data, sistem tidak mengumpulkan Nomor Induk Kependudukan
                  (NIK), foto KTP/KIA, maupun Kartu Keluarga. Kami hanya memproses data esensial
                  untuk penerbitan kartu digital:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-[#111216]">Data Publik Kartu:</strong> Nama tampilan,
                    In-Game Name (IGN), Divisi Game, Wilayah domisili, Role/Posisi, rating OVR, dan
                    foto profil.
                  </li>
                  <li>
                    <strong className="text-[#111216]">Data Kontak Terlindungi:</strong> Alamat
                    email dan nomor WhatsApp/kontak tersimpan terenkripsi dan tidak pernah
                    dipublikasikan.
                  </li>
                  <li>
                    <strong className="text-[#111216]">Pembersihan Metadata (EXIF Stripping):</strong>{" "}
                    Seluruh foto yang diunggah dibersihkan dari koordinat GPS dan informasi
                    perangkat.
                  </li>
                </ul>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">04</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Perlindungan Atlet di Bawah 18 Tahun
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-3">
                <p>
                  Pemrosesan data pendaftar berusia di bawah 18 tahun menerapkan perlindungan khusus:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    Wajib menyertakan nama dan kontak orang tua atau wali sebelum profil aktif.
                  </li>
                  <li>
                    Foto profil publik dan kontak disembunyikan secara bawaan pada halaman publik.
                  </li>
                  <li>
                    Orang tua atau wali berhak meminta penutupan atau penarikan data publik anak
                    kapan saja melalui kanal kontak resmi kami.
                  </li>
                </ul>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">05</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Hak Subjek Data
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-2">
                <p>Berdasarkan UU PDP, Anda memiliki hak penuh atas data Anda:</p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-[#111216]">Hak Akses:</strong> Melihat seluruh data
                    pribadi Anda melalui menu Privasi Akun.
                  </li>
                  <li>
                    <strong className="text-[#111216]">Hak Koreksi:</strong> Memperbarui data yang
                    tidak akurat atau mengalami perubahan.
                  </li>
                  <li>
                    <strong className="text-[#111216]">Hak Penghapusan:</strong> Mengajukan
                    permohonan penutupan akun dan penghapusan data identitas.
                  </li>
                </ul>
              </div>
            </article>

            <article className="pt-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#8A6208] block">06</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Petugas Perlindungan Data (DPO)
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-2 text-sm">
                <p>
                  Untuk pertanyaan privasi data atau pengajuan hak subjek data, hubungi petugas
                  kami:
                </p>
                <div className="font-mono text-xs text-[#111216] space-y-1.5 pt-2">
                  <p>Entitas Pengendali: {BRAND_CONTACT.name}</p>
                  <p>
                    Email:{" "}
                    <a
                      href={BRAND_CONTACT.emailHref}
                      className="text-[#B80D3B] font-bold underline"
                    >
                      {BRAND_CONTACT.email}
                    </a>
                  </p>
                  <p>
                    WhatsApp:{" "}
                    <a
                      href={BRAND_CONTACT.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#B80D3B] font-bold underline"
                    >
                      {BRAND_CONTACT.whatsappDisplay}
                    </a>
                  </p>
                  <p>
                    Instagram:{" "}
                    <a
                      href={BRAND_CONTACT.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#B80D3B] font-bold underline"
                    >
                      {BRAND_CONTACT.instagramHandle}
                    </a>
                  </p>
                  <p>Wilayah Operasional: {BRAND_CONTACT.regionLabel}</p>
                </div>
              </div>
            </article>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
