import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import {
  ShieldCheck,
  Award,
  FileText,
  CheckCircle2,
  ChevronRight,
  Lock,
  ArrowRight,
} from "lucide-react";
import { ENTITY_REGISTRY } from "@/lib/entities/registry";

export const metadata: Metadata = {
  title: "Standar Verifikasi Digital",
  description:
    "Standar verifikasi satu tahap mandiri ESPORT SUMBAR untuk penerbitan lencana verifikasi dan nomor registrasi keabsahan digital.",
};

const STEPS = [
  {
    num: "01",
    title: "Pendaftaran Profil Mandiri",
    desc: "Pengguna membuat profil pribadi (Atlet atau Pelatih) dan dapat mengelola profil organisasi atau Event Organizer dari 8 entitas ekosistem dengan perlindungan privasi penuh.",
  },
  {
    num: "02",
    title: "Pengunggahan Dokumen Bukti",
    desc: "Pengguna mengunggah bukti keaktifan non-KTP sesuai jenis entitas: tangkapan layar akun in-game dan UID, SK kepengurusan tim, surat tugas pembina, portofolio turnamen EO, atau piagam kompetisi.",
  },
  {
    num: "03",
    title: "Penelaahan Kurator Wilayah",
    desc: "Tim verifikator platform memeriksa keabsahan dokumen dan domisili Sumatera Barat dalam antrean telaah terpadu dengan estimasi 1 hingga 3 hari kerja.",
  },
  {
    num: "04",
    title: "Penerbitan Lencana & Nomor Registrasi",
    desc: "Setelah disetujui, nomor registrasi tunggal berformat ESP-SB-VER-YYYY-XXXX diterbitkan bersama lencana verifikasi emas aktif selama 12 bulan.",
  },
];

function getEntityCriteria(entityType: string): string {
  switch (entityType) {
    case "player":
      return "Tangkapan layar profil game (IGN & UID), bukti domisili Sumatera Barat, dan portofolio kejuaraan.";
    case "coach":
      return "Sertifikat kepelatihan atau analis, surat tugas tim, atau portofolio pembinaan atlet aktif.";
    case "team":
      return "SK kepengurusan klub, daftar roster aktif terdata, dan bukti domisili operasional tim.";
    case "organizer":
      return "Profil resmi Event Organizer, portofolio atau rencana penyelenggaraan turnamen, serta kontak penanggung jawab panitia (membuka hak turnamen ber-rating).";
    case "community":
      return "Profil komunitas, dokumentasi kegiatan gathering atau turnamen lokal, dan kontak pengurus.";
    case "school":
      return "SK penetapan ekstrakurikuler esport sekolah dan surat penunjukan guru pembina resmi.";
    case "campus":
      return "SK pembentukan UKM atau komunitas esport kampus dan surat keterangan kemahasiswaan.";
    case "venue":
      return "Foto arena operasional, spesifikasi perangkat PC atau mobile station, serta alamat lengkap venue.";
    default:
      return "Dokumen identitas organisasi dan bukti aktivitas di Sumatera Barat.";
  }
}

export default function VerificationStandardPage() {
  const entities = Object.values(ENTITY_REGISTRY);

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
              <span className="text-[#D8A93A] font-bold">Standar Verifikasi</span>
            </nav>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Verifikasi Satu Tahap Mandiri</span>
            </span>
            <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95]">
              Standar Verifikasi Identitas Digital
            </h1>
            <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl mt-4 leading-relaxed">
              Pedoman lengkap tata kelola validasi profil atlet, pelatih, tim, event organizer,
              komunitas, sekolah, kampus, dan venue dalam ekosistem ESPORT SUMBAR.
            </p>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Verification Flow */}
        <section className="bg-[#F3F0E8] text-[#111216] py-14 sm:py-18">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="flex items-center gap-2.5 pb-5 border-b-2 border-[#111216] mb-2">
                <Award className="w-5 h-5 text-[#8A6208]" aria-hidden="true" />
                <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                  Alur Verifikasi Terpadu
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-b border-[#111216]/14">
                {STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="py-7 border-t border-[#111216]/14 first:border-t-0 md:[&:nth-child(2)]:border-t-0 flex gap-5"
                  >
                    <span className="font-heading text-5xl font-black text-[#B80D3B] leading-none tabular-nums shrink-0">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[#4E5260] mt-2 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Band 3: Graphite Single Registration Serial Interlude */}
        <section className="bg-[#13151C] text-[#F7F6F2] border-y border-white/12 py-12 sm:py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] block">
                Struktur Registrasi Tunggal
              </span>
              <div className="font-mono text-2xl sm:text-4xl font-black text-[#F7F6F2] tracking-wider mt-2">
                ESP-SB-VER-<span className="text-[#D8A93A]">YYYY</span>-
                <span className="text-[#2BB673]">XXXX</span>
              </div>
              <p className="text-sm text-[#A8ABB6] mt-3 max-w-xl leading-relaxed">
                Setiap lencana verifikasi memuat kode platform (ESP-SB), kode verifikasi (VER),
                tahun penerbitan (YYYY), dan 4 digit unik heksadesimal (XXXX).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/me/verification"
                className="btn-v5-primary text-xs uppercase tracking-wider"
              >
                <span>Ajukan Verifikasi</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/verify"
                className="btn-v5-outline-dark text-xs uppercase tracking-wider"
              >
                Cek Keaslian QR
              </Link>
            </div>
          </div>
        </section>

        {/* Band 4: Warm Chalk 8-Entity Requirements (Open 2-Column Hairline Split) */}
        <section className="bg-[#FAF9F5] text-[#111216] py-14 sm:py-18">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b-2 border-[#111216] mb-2">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-[#B80D3B]" aria-hidden="true" />
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                    Persyaratan Dokumen per Bidang Entitas ({entities.length} Entitas)
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#4E5260]">
                  PDF / JPG / PNG (Maks. 5MB, Tanpa KTP)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-b border-[#111216]/14">
                {entities.map((ent) => (
                  <div
                    key={ent.type}
                    className="py-6 border-t border-[#111216]/14 first:border-t-0 md:[&:nth-child(2)]:border-t-0 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-3 mb-2">
                        <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                          {ent.label}
                        </h3>
                        <span className="font-mono text-xs font-bold text-[#8A6208] uppercase">
                          {ent.code}
                        </span>
                      </div>
                      <p className="text-sm text-[#4E5260] leading-relaxed">
                        {getEntityCriteria(ent.type)}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#157A4B] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Format PDF / JPG / PNG (maks. 5MB)</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Privacy & Document Security Editorial Callout */}
              <div className="mt-12 border-l-[3px] border-[#8A6208] pl-5 py-1 flex items-start gap-4">
                <Lock className="w-5 h-5 text-[#8A6208] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Perlindungan Data Pribadi Dokumen Verifikasi
                  </h3>
                  <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed max-w-3xl">
                    Dokumen pendukung yang Anda unggah disimpan dalam penyimpanan privat
                    terenkripsi. Berkas hanya dapat diakses oleh kurator platform melalui URL
                    sementara bertanda tangan kriptografis pendek (kedaluwarsa dalam 60 detik) dan
                    tidak pernah dipublikasikan secara terbuka.
                  </p>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
