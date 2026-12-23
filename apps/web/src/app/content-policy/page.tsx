import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export const metadata: Metadata = {
  title: "Kebijakan Konten & Pedoman UGC",
  description:
    "Kebijakan konten buatan pengguna (UGC), larangan klaim sepihak, dan pedoman integritas komunitas ESPORT SUMBAR.",
  alternates: {
    canonical: "/content-policy",
  },
};

export default function ContentPolicyPage() {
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
              <span className="text-[#D8A93A] font-bold">Kebijakan Konten</span>
            </nav>

            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Pedoman Integritas &amp; UGC
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.98] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              Kebijakan Konten &amp; Integritas Platform
            </h1>
            <p className="text-sm sm:text-base text-[#C4C8D4] leading-relaxed mt-3 max-w-2xl drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Standar perilaku, ketentuan konten buatan pengguna (User Generated Content), serta
              mekanisme moderasi dalam ekosistem ESPORT SUMBAR.
            </p>
          </div>
        </section>

        {/* Warm Editorial Chalk Reading Band */}
        <section className="bg-[#FAF9F5] text-[#111216] py-14 sm:py-18">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 divide-y divide-[#111216]/14 text-sm sm:text-base leading-relaxed">
            <article className="pb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">01</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Prinsip Konten Mandiri (UGC)
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  Seluruh teks bio, nama tim, logo organisasi, foto profil, deskripsi turnamen, dan
                  rekam jejak kejuaraan yang dimasukkan oleh pengguna merupakan konten buatan
                  pengguna. Pengguna bertanggung jawab penuh atas kebenaran, kepemilikan hak cipta,
                  dan dampak hukum dari materi yang diunggah.
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">02</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Larangan Klaim Representasi Sepihak
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-3">
                <p>
                  Pengguna dilarang keras mengaku mewakili, mengatasnamakan, atau menyematkan
                  sebutan organisasi luar, asosiasi lain, atau entitas hukum pihak ketiga dalam bio,
                  nama profil, atau nama turnamen tanpa mandat tertulis yang valid.
                </p>
                <p className="border-l-2 border-[#B80D3B] pl-4 text-xs sm:text-sm font-semibold text-[#111216]">
                  Penyalahgunaan nama institusi atau klaim sepihak yang menyesatkan publik dapat
                  mengakibatkan pencabutan status verifikasi dan penonaktifan akun secara permanen.
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">03</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Perlindungan Atlet di Bawah Umur
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260]">
                <p>
                  Untuk atlet berusia di bawah 18 tahun, pendaftaran profil wajib menyertakan
                  persetujuan tertulis dari orang tua atau wali. Platform secara bawaan
                  menyembunyikan foto profil publik dan kontak anak guna menjaga keselamatan ruang
                  digital.
                </p>
              </div>
            </article>

            <article className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <span className="font-mono text-xs font-bold text-[#B80D3B] block">04</span>
                <h2 className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                  Hak Moderasi &amp; Penangguhan
                </h2>
              </div>
              <div className="md:col-span-8 text-[#4E5260] space-y-2">
                <p>Administrator ESPORT SUMBAR berwenang penuh untuk:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Meninjau dan menolak pengajuan verifikasi yang tidak memenuhi kriteria
                    integritas data.
                  </li>
                  <li>
                    Menyembunyikan profil publik atau turnamen yang memuat konten perjudian, ujaran
                    kebencian, atau pornografi.
                  </li>
                  <li>
                    Menangguhkan akun yang terbukti melakukan manipulasi data identitas, boosting,
                    atau kecurangan kompetisi.
                  </li>
                </ul>
              </div>
            </article>

            <div className="pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                  Menemukan Konten yang Melanggar Pedoman?
                </h3>
                <p className="text-sm text-[#4E5260] mt-1">
                  Kirimkan laporan pelanggaran kepada tim moderasi kami melalui halaman kontak atau
                  email{" "}
                  <a
                    href={BRAND_CONTACT.emailHref}
                    className="text-[#B80D3B] font-semibold underline underline-offset-2"
                  >
                    {BRAND_CONTACT.email}
                  </a>{" "}
                  beserta tautan profil atau bukti tangkapan layar.
                </p>
              </div>
              <Link href="/contact" className="btn-v5-primary text-xs sm:text-sm shrink-0">
                <span>Laporkan Pelanggaran</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
