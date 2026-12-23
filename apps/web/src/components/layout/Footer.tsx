"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo, OwnershipNote } from "@/components/brand";
import { ShieldCheck } from "lucide-react";
import { MarawaTopRule } from "@/components/motion/EditorialMotion";

const CURRENT_YEAR = 2026;

export function Footer() {
  return (
    <footer className="relative w-full bg-[#0B0C10] border-t border-white/12 text-[#A8ABB6] font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-24 lg:pb-12 flex flex-col gap-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <BrandLogo variant="lockup" size="md" withLink={true} />

            <p className="text-sm text-[#A8ABB6] max-w-sm leading-relaxed">
              Pusat kartu identitas digital ESPORT ID, direktori 8 entitas, arena turnamen Event
              Organizer, dan sistem rating OVR terhubung untuk 19 kota dan kabupaten Sumatera Barat.
            </p>

            {/* Open Typographic Contact & Social Row (Zero Box Soup) */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-bold text-[#F7F6F2]">
              <a
                href="mailto:halo@esportsumbar.id"
                className="link-editorial text-[#F7F6F2] hover:text-[#D8A93A]"
              >
                halo@esportsumbar.id
              </a>
              <a
                href="https://instagram.com/esportsumbar"
                target="_blank"
                rel="noopener noreferrer"
                className="link-editorial text-[#A8ABB6] hover:text-[#F7F6F2]"
              >
                Instagram
              </a>
              <a
                href="https://youtube.com/@esportsumbar"
                target="_blank"
                rel="noopener noreferrer"
                className="link-editorial text-[#A8ABB6] hover:text-[#F7F6F2]"
              >
                YouTube
              </a>
            </div>
          </div>

          {/* Col 1: Direktori 8 Entitas (2 cols) */}
          <div className="lg:col-span-2 flex flex-col gap-2.5 text-xs">
            <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-sm pb-2 border-b border-white/10">
              Direktori 8 Entitas
            </span>
            <Link href="/players" className="hover:text-white transition-colors py-0.5">
              Atlet / Pemain
            </Link>
            <Link href="/teams" className="hover:text-white transition-colors py-0.5">
              Tim Esport
            </Link>
            <Link href="/coaches" className="hover:text-white transition-colors py-0.5">
              Pelatih
            </Link>
            <Link href="/explore?tab=organizer" className="hover:text-white transition-colors py-0.5">
              Event Organizer
            </Link>
            <Link href="/communities" className="hover:text-white transition-colors py-0.5">
              Komunitas
            </Link>
            <Link href="/venues" className="hover:text-white transition-colors py-0.5">
              Venue / Arena
            </Link>
            <Link href="/campuses" className="hover:text-white transition-colors py-0.5">
              UKM Kampus
            </Link>
            <Link href="/schools" className="hover:text-white transition-colors py-0.5">
              Ekskul Sekolah
            </Link>
          </div>

          {/* Col 2: Kompetisi & Sistem Rating (3 cols) */}
          <div className="lg:col-span-3 flex flex-col gap-2.5 text-xs">
            <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-sm pb-2 border-b border-white/10">
              Turnamen &amp; Rating
            </span>
            <Link href="/tournaments" className="hover:text-white transition-colors py-0.5">
              Turnamen Aktif Sumbar
            </Link>
            <Link href="/me/organizer" className="hover:text-white transition-colors py-0.5">
              Workspace Event Organizer
            </Link>
            <Link href="/leaderboard" className="hover:text-white transition-colors py-0.5">
              Papan Peringkat OVR
            </Link>
            <Link href="/rating-rules" className="hover:text-white transition-colors py-0.5">
              Ketentuan &amp; Formula ESBR
            </Link>
            <Link href="/explore" className="hover:text-white transition-colors py-0.5">
              Jelajah Direktori
            </Link>
            <Link href="/games" className="hover:text-white transition-colors py-0.5">
              Katalog Game Resmi
            </Link>
            <Link href="/regions" className="hover:text-white transition-colors py-0.5">
              19 Wilayah Sumbar
            </Link>
            <Link href="/verify" className="hover:text-white transition-colors py-0.5">
              Cek Keaslian ESPORT ID
            </Link>
            <Link
              href="/verification-standard"
              className="text-[#D8A93A] hover:text-white transition-colors inline-flex items-center gap-1.5 font-bold py-0.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Standar Verifikasi</span>
            </Link>
          </div>

          {/* Col 3: Panduan & Legal (2 cols) */}
          <div className="lg:col-span-2 flex flex-col gap-2.5 text-xs">
            <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-sm pb-2 border-b border-white/10">
              Panduan &amp; Legal
            </span>
            <Link href="/how-it-works" className="hover:text-white transition-colors py-0.5">
              Alur Pendaftaran
            </Link>
            <Link href="/about" className="hover:text-white transition-colors py-0.5">
              Tentang Kami
            </Link>
            <Link href="/faq" className="hover:text-white transition-colors py-0.5">
              FAQ
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors py-0.5">
              Hubungi Kami
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors py-0.5">
              Kebijakan Privasi (UU PDP)
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors py-0.5">
              Syarat &amp; Ketentuan
            </Link>
            <Link href="/content-policy" className="hover:text-white transition-colors py-0.5">
              Kebijakan Konten
            </Link>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#8B8F9C]">
          <span>{`\u00A9 ${CURRENT_YEAR} ESPORT SUMBAR. Hak cipta dilindungi.`}</span>
          <OwnershipNote />
        </div>
      </div>

      {/* Closing Marawa Heritage Anchor */}
      <MarawaTopRule />
    </footer>
  );
}
