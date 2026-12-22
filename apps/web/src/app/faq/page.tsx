"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HelpCircle, ChevronDown, Search, MessageSquare } from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
  category: string;
}

const FAQ_DATA: FaqItem[] = [
  {
    category: "Dasar & Akun",
    q: "Apa itu platform ESPORT SUMBAR?",
    a: "ESPORT SUMBAR adalah platform independen penyedia identitas digital (ESPORT ID), direktori 8 entitas ekosistem esport Sumatera Barat termasuk Event Organizer, sistem rating ESBR, dan verifikasi satu pintu.",
  },
  {
    category: "Dasar & Akun",
    q: "Bagaimana aturan kepemilikan profil dalam satu akun?",
    a: "Setiap akun memiliki maksimal 1 profil pribadi (Atlet atau Pelatih) untuk menjamin keaslian identitas individu, dan tetap dapat membuat serta mengelola profil organisasi (Tim, Event Organizer, Komunitas, Venue, Kampus, Sekolah) termasuk berbagi akses dengan Co-Manager.",
  },
  {
    category: "Kartu & Identitas",
    q: "Bagaimana cara menerbitkan kartu digital ESPORT ID?",
    a: "Daftar akun, konfirmasi email, lalu selesaikan alur pendaftaran profil (/onboarding). Setelah memilih bidang entitas, melengkapi data, dan mengunggah foto atau logo, kartu digital 5:7 dan ESPORT ID unik langsung aktif.",
  },
  {
    category: "Kartu & Identitas",
    q: "Apa perbedaan Tier Kartu dan Lencana Verifikasi?",
    a: "Tier Kartu terdiri dari 4 tingkatan fisik: Rookie (Matte Bronze), Contender (Satin Silver), Elite (Brushed Gold), dan Legend (Prismatic Obsidian) yang berkembang dari kelengkapan data, koneksi ekosistem, dan prestasi tervalidasi. Lencana Verifikasi Emas diberikan setelah penelaahan berkas bukti oleh tim kurator ESPORT SUMBAR.",
  },
  {
    category: "Verifikasi",
    q: "Dokumen apa yang dibutuhkan untuk verifikasi profil?",
    a: "Cukup unggah bukti non-KTP seperti tangkapan layar profil akun in-game yang menampilkan IGN dan UID, kartu pelajar/mahasiswa, atau surat keterangan pengurus tim/komunitas. ESPORT SUMBAR tidak pernah meminta KTP atau NIK.",
  },
  {
    category: "Ekosistem",
    q: "Bagaimana cara menghubungkan Atlet dengan Tim, Komunitas, atau Venue?",
    a: "Kunjungi halaman profil tujuan lalu klik tombol aksi ekosistem (misalnya Ajukan Gabung Tim atau Undang ke Roster), atau buka Pusat Ekosistem (/me/ecosystem). Semua koneksi memerlukan persetujuan dua arah dan langsung tampil pada profil serta kartu digital.",
  },
  {
    category: "Privasi & Keamanan",
    q: "Bagaimana perlindungan data pribadi dan atlet di bawah 18 tahun?",
    a: "Sesuai UU PDP No. 27/2022, kontak pribadi dan alamat detail tidak dipublikasikan. Pendaftaran atlet di bawah 18 tahun wajib menyertakan persetujuan orang tua/wali dan foto profil disembunyikan secara default pada tampilan publik.",
  },
];

export default function FaqPage() {
  const [search, setSearch] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filteredFaqs = FAQ_DATA.filter(
    (item) =>
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 py-10 pb-24 lg:pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        <div className="flex items-center gap-2 text-xs font-mono text-[#8E97B4] mb-6">
          <Link href="/" className="hover:text-white transition-colors">
            Beranda
          </Link>
          <span>/</span>
          <span className="text-white">Tanya Jawab (FAQ)</span>
        </div>

        <header className="mb-10 text-center flex flex-col items-center">
          <span className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-[#D4AF37] mb-2">
            <HelpCircle className="w-4 h-4" />
            <span>Pusat Informasi</span>
          </span>
          <h1 className="font-heading text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white mb-3">
            Pertanyaan yang Sering Diajukan
          </h1>
          <p className="text-sm sm:text-base text-[#8E97B4] max-w-xl leading-relaxed">
            Jawaban ringkas seputar kartu digital ESPORT ID, aturan ekosistem 8 entitas, dan
            verifikasi satu pintu ESPORT SUMBAR.
          </p>

          <div className="w-full max-w-md mt-6 relative">
            <Search className="w-4 h-4 text-[#8E97B4] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pertanyaan atau kata kunci..."
              className="w-full min-h-[46px] bg-[#0C0C26] border border-[#242456] focus:border-[#D91147] rounded-xl pl-11 pr-4 text-sm text-white placeholder:text-[#8E97B4] outline-none"
            />
          </div>
        </header>

        <div className="flex flex-col gap-3">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-[#14143A]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-lg bg-[#14143A] border border-[#242456] text-[#C8CEEA] shrink-0">
                        {faq.category}
                      </span>
                      <h2 className="text-sm sm:text-base font-bold text-white leading-snug">
                        {faq.q}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 text-sm text-[#C8CEEA] leading-relaxed border-t border-[#242456]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center rounded-2xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Tidak ada pertanyaan yang cocok dengan kata kunci tersebut.
            </div>
          )}
        </div>

        <div className="mt-10 p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-heading text-xl font-bold uppercase text-white">
              Masih Punya Pertanyaan?
            </h3>
            <p className="text-xs text-[#8E97B4] mt-1">
              Hubungi tim layanan ESPORT SUMBAR melalui formulir kontak resmi atau halo@esportsumbar.id.
            </p>
          </div>
          <Link
            href="/contact"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold text-xs inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Hubungi Kami</span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
