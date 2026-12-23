import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Layanan",
  description:
    "Ketentuan penggunaan platform, penerbitan kartu digital ESPORT ID, tata kelola Co-Manager, serta lisensi konten ESPORT SUMBAR.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Arena Obsidian Masthead */}
        <section className="relative overflow-hidden bg-[#0B0C10] border-b border-white/10 py-12 sm:py-16">
          <EditorialBackdrop variant="media" opacityClass="opacity-[0.19]" />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-2 text-xs font-mono text-[#C4C8D4] mb-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <Link href="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Syarat &amp; Ketentuan</span>
            </nav>

            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Ketentuan Penggunaan Platform
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.98] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              Syarat &amp; Ketentuan Layanan
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#C4C8D4] mt-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <span>Penyedia &amp; Pemverifikasi: ESPORT SUMBAR</span>
              <span>/</span>
              <span>Berlaku sejak 2026</span>
            </div>
          </div>
        </section>

        {/* Warm Chalk Editorial Reading Band */}
        <section className="bg-[#FAF9F5] text-[#111216] py-14 sm:py-18">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 divide-y divide-[#111216]/14 text-sm sm:text-base leading-relaxed">
            <article className="pb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">01</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Penyedia Platform
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  Platform <strong className="text-[#111216]">ESPORT SUMBAR</strong> disediakan dan
                  dikelola secara mandiri sebagai pangkalan data, kartu identitas digital, arena
                  turnamen, dan sistem rating ESBR ekosistem esport Sumatera Barat. Seluruh
                  operasional, verifikasi profil, kurasi direktori, dan regulasi platform dijalankan
                  di bawah kendali teknis tunggal ESPORT SUMBAR.
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">02</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Tata Kelola Akun &amp; Co-Manager
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  Setiap akun pengguna hanya diperkenankan memiliki satu profil pribadi (Atlet atau
                  Pelatih) dan dapat mendaftarkan serta mengelola profil organisasi resmi (Tim,
                  Event Organizer, Komunitas, Venue, Kampus, atau Sekolah) sebagai pengurus
                  (Co-Manager). Pemalsuan identitas, manipulasi IGN, joki akun game, atau pengaturan
                  skor turnamen berakibat penangguhan permanen.
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">03</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Merek, Hak Cipta &amp; Lisensi Konten
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-3">
                <p>
                  Nama <strong className="text-[#111216]">ESPORT SUMBAR</strong>, tanda merek,
                  desain kartu kolektor Marawa Monolith, dan kode sistem dilindungi hukum kekayaan
                  intelektual Republik Indonesia.
                </p>
                <p>
                  Dengan mengunggah foto profil, logo organisasi, dan riwayat prestasi, pengguna
                  memberikan lisensi terbatas, non-eksklusif, dan bebas royalti kepada ESPORT SUMBAR
                  untuk menampilkannya pada kartu identitas publik, direktori, dan halaman turnamen.
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#8A6208] block">04</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Verifikasi Satu Pintu &amp; Rating ESBR
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  Verifikasi profil dilakukan dalam satu tahap oleh kurator ESPORT SUMBAR untuk
                  menerbitkan lencana berformat <strong className="text-[#111216]">ESP-SB-VER-YYYY-XXXX</strong>.
                  Rating ESBR dihitung secara deterministik dari pertandingan turnamen ber-rating
                  sesuai dokumen <Link href="/rating-rules" className="text-[#B80D3B] font-bold underline">Ketentuan Rating ESBR</Link>.
                </p>
              </div>
            </article>

            <article className="pt-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#111216] block">05</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Hukum yang Berlaku
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  ESPORT SUMBAR berhak memperbarui Syarat dan Ketentuan ini sewaktu-waktu. Seluruh
                  ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik
                  Indonesia. Pertanyaan hukum atau korespondensi resmi dapat dikirim ke{" "}
                  <a
                    href={BRAND_CONTACT.emailHref}
                    className="text-[#B80D3B] font-semibold underline underline-offset-2"
                  >
                    {BRAND_CONTACT.email}
                  </a>
                  .
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
