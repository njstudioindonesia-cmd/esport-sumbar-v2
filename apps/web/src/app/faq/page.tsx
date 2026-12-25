"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import {
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Search,
  MessageSquare,
  ArrowRight,
} from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
  category: string;
}

const FAQ_DATA: FaqItem[] = [
  {
    category: "Dasar & Akun",
    q: "Apa itu platform ESPORT SUMBAR?",
    a: "Platform independen penyedia identitas digital (ESPORT ID), direktori 8 entitas esport Sumatera Barat, rating ESBR, dan verifikasi satu pintu.",
  },
  {
    category: "Dasar & Akun",
    q: "Bagaimana aturan kepemilikan profil dalam satu akun?",
    a: "Setiap akun memiliki maksimal 1 profil pribadi (Atlet atau Pelatih), dan bebas membuat atau mengelola profil organisasi (Tim, EO, Komunitas, Venue, Kampus, Sekolah) bersama Co-Manager.",
  },
  {
    category: "Kartu & Identitas",
    q: "Bagaimana cara menerbitkan kartu digital ESPORT ID?",
    a: "Daftar akun, konfirmasi email, lalu selesaikan alur onboarding (/onboarding). Setelah melengkapi profil dan foto atau logo, kartu 5:7 Marawa Monolith dan ESPORT ID langsung aktif.",
  },
  {
    category: "Kartu & Identitas",
    q: "Apa perbedaan Tier Kartu dan Lencana Verifikasi?",
    a: "Tier Kartu (Rookie Bronze, Contender Silver, Elite 24K Gold, Legend Prismatic Obsidian) mencerminkan progres data, ekosistem, dan performa turnamen. Lencana Verifikasi Emas diterbitkan setelah penelaahan berkas oleh kurator.",
  },
  {
    category: "Verifikasi",
    q: "Dokumen apa yang dibutuhkan untuk verifikasi profil?",
    a: "Unggah bukti non-KTP seperti tangkapan layar IGN/UID in-game, kartu pelajar atau mahasiswa, atau surat pengurus tim. ESPORT SUMBAR tidak pernah meminta KTP atau NIK.",
  },
  {
    category: "Ekosistem",
    q: "Bagaimana cara menghubungkan Atlet dengan Tim, Komunitas, atau Venue?",
    a: "Klik tombol koneksi pada profil tujuan atau buka Pusat Ekosistem (/me/ecosystem). Semua koneksi memerlukan persetujuan dua arah dan langsung tampil di profil serta kartu.",
  },
  {
    category: "Privasi & Keamanan",
    q: "Bagaimana perlindungan data pribadi dan atlet di bawah 18 tahun?",
    a: "Sesuai UU PDP No. 27/2022, kontak pribadi tidak dipublikasikan. Atlet di bawah 18 tahun wajib menyertakan persetujuan orang tua atau wali dan fotonya disembunyikan secara bawaan.",
  },
];

const CATEGORIES = [
  "Semua",
  "Dasar & Akun",
  "Kartu & Identitas",
  "Verifikasi",
  "Ekosistem",
  "Privasi & Keamanan",
];

const FAQ_JSON_LD_HTML = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_DATA.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
}).replace(/</g, "\\u003c");

export default function FaqPage() {
  const prefersReduced = useReducedMotion();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filteredFaqs = useMemo(() => {
    const q = search.toLowerCase().trim();
    return FAQ_DATA.filter((item) => {
      const matchCat = activeCategory === "Semua" || item.category === activeCategory;
      const matchSearch =
        !q ||
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [search, activeCategory]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: FAQ_JSON_LD_HTML }}
      />
      <Navbar />

      <main className="flex-1">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="relative overflow-hidden bg-[#0B0C10] border-b border-white/12 py-6 sm:py-12">
          <EditorialBackdrop variant="media" opacityClass="opacity-[0.19]" />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#A8ABB6] mb-4 sm:mb-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Tanya Jawab (FAQ)</span>
            </nav>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              <span>Pusat Informasi</span>
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1.5 leading-[0.95] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              Pertanyaan yang Sering Diajukan
            </h1>
            <p className="text-sm sm:text-base text-[#D4D7E0] max-w-2xl mt-3 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Panduan cepat seputar ESPORT ID, 8 entitas, privasi data, dan verifikasi.
            </p>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Search + Open Hairline Accordion */}
        <section className="bg-[#F3F0E8] text-[#111216] py-8 sm:py-14 min-h-[55vh]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              {/* Search & Sliding Category Filter */}
              <div className="flex flex-col gap-4 pb-4 sm:pb-5 border-b border-[#111216]/14 mb-2">
                <div className="relative w-full">
                  <Search
                    className="w-4 h-4 text-[#4E5260] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setOpenIdx(0);
                    }}
                    placeholder="Cari pertanyaan, verifikasi, atau ESPORT ID..."
                    aria-label="Cari pertanyaan FAQ"
                    className="w-full min-h-[46px] bg-transparent border-b-2 border-[#111216]/25 focus:border-[#B80D3B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B80D3B]/25 rounded-t pl-7 pr-3 text-base text-[#111216] placeholder:text-[#4E5260]/70 transition-colors"
                  />
                </div>

                <div
                  role="tablist"
                  aria-label="Filter kategori pertanyaan"
                  className="flex items-center gap-4 sm:gap-5 overflow-x-auto scrollbar-none"
                >
                  {CATEGORIES.map((cat) => {
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setActiveCategory(cat);
                          setOpenIdx(0);
                        }}
                        className={`relative pb-2.5 text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-colors min-h-[44px] sm:min-h-[40px] flex items-center cursor-pointer ${
                          active
                            ? "text-[#111216] font-bold"
                            : "text-[#4E5260] hover:text-[#111216]"
                        }`}
                      >
                        <span>{cat}</span>
                        {active &&
                          (prefersReduced ? (
                            <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#B80D3B]" />
                          ) : (
                            <motion.span
                              layoutId="faq-cat-underline"
                              transition={{ type: "spring", stiffness: 420, damping: 34 }}
                              className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#B80D3B]"
                            />
                          ))}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Open Hairline Accordion */}
              {filteredFaqs.length > 0 ? (
                <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                  {filteredFaqs.map((faq, idx) => {
                    const isOpen = openIdx === idx;
                    return (
                      <div key={faq.q}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenIdx(isOpen ? null : idx)}
                          className="w-full py-4 sm:py-5 text-left flex items-start sm:items-center justify-between gap-4 hover:text-[#B80D3B] transition-colors cursor-pointer"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#B80D3B] sm:w-36 shrink-0">
                              {faq.category}
                            </span>
                            <h2 className="font-heading text-lg sm:text-2xl font-bold text-[#111216] leading-snug">
                              {faq.q}
                            </h2>
                          </div>
                          <ChevronDown
                            className={`w-5 h-5 text-[#111216] shrink-0 mt-1 sm:mt-0 transition-transform duration-200 ${
                              isOpen ? "rotate-180 text-[#B80D3B]" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {isOpen && (
                          <div className="pb-5 sm:pl-40 pr-2 sm:pr-4 text-sm sm:text-base text-[#4E5260] leading-relaxed">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 border-b border-[#111216]/14 text-sm text-[#4E5260]">
                  Tidak ada pertanyaan yang cocok.
                </div>
              )}

              {/* Bottom Editorial Escalation Strip */}
              <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t-2 border-[#111216] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest text-[#8A6208] font-bold">
                    Bantuan Langsung
                  </span>
                  <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1">
                    Masih Punya Pertanyaan?
                  </h3>
                  <p className="text-sm text-[#4E5260] mt-1">
                    Hubungi kami via{" "}
                    <a
                      href={BRAND_CONTACT.emailHref}
                      className="text-[#B80D3B] font-semibold underline"
                    >
                      {BRAND_CONTACT.email}
                    </a>{" "}
                    atau WhatsApp{" "}
                    <a
                      href={BRAND_CONTACT.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#B80D3B] font-semibold underline"
                    >
                      {BRAND_CONTACT.whatsappDisplay}
                    </a>
                    .
                  </p>
                </div>
                <Link
                  href="/contact"
                  className="btn-v5-primary text-xs uppercase tracking-wider shrink-0"
                >
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>Hubungi Kami</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
