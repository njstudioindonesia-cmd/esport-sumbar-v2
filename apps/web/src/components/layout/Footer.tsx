"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo, OwnershipNote } from "@/components/brand";
import { Mail, ShieldCheck } from "lucide-react";

const CURRENT_YEAR = 2026;

export function Footer() {
  return (
    <footer className="relative w-full bg-[#080B1A] border-t border-white/10 pt-14 pb-28 lg:pb-12 text-[#94A3B8] font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <BrandLogo variant="lockup" size="md" withLink={true} />

            <p className="text-xs text-[#C8CEEA] max-w-sm leading-relaxed">
              Platform kartu kolektor ESPORT ID, direktori 8 entitas, turnamen Event Organizer, dan
              sistem rating OVR Sumatera Barat independen oleh{" "}
              <strong className="text-white">ESPORT SUMBAR</strong>.
            </p>

            {/* Social & Official Email */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://instagram.com/esportsumbar"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] flex items-center justify-center text-[#C8CEEA] hover:text-white transition-colors"
                aria-label="Instagram ESPORT SUMBAR"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://youtube.com/@esportsumbar"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] flex items-center justify-center text-[#C8CEEA] hover:text-white transition-colors"
                aria-label="YouTube ESPORT SUMBAR"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href="mailto:halo@esportsumbar.id"
                className="min-h-[40px] px-3.5 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] flex items-center gap-2 text-xs font-mono text-[#C8CEEA] hover:text-white transition-colors"
                aria-label="Email resmi ESPORT SUMBAR"
              >
                <Mail className="w-4 h-4 text-[#FF4D79]" />
                <span>halo@esportsumbar.id</span>
              </a>
            </div>
          </div>

          {/* Col 1: Direktori 7 Entitas */}
          <div className="flex flex-col gap-2.5 text-xs">
            <span className="font-heading font-bold text-white uppercase tracking-wider text-sm mb-1">
              Direktori 8 Entitas
            </span>
            <Link href="/players" className="hover:text-white transition-colors">
              Atlet / Pemain
            </Link>
            <Link href="/teams" className="hover:text-white transition-colors">
              Tim Esport
            </Link>
            <Link href="/coaches" className="hover:text-white transition-colors">
              Pelatih
            </Link>
            <Link href="/tournaments" className="hover:text-white transition-colors">
              Event Organizer &amp; Turnamen
            </Link>
            <Link href="/communities" className="hover:text-white transition-colors">
              Komunitas
            </Link>
            <Link href="/venues" className="hover:text-white transition-colors">
              Venue / Arena
            </Link>
            <Link href="/campuses" className="hover:text-white transition-colors">
              UKM Kampus
            </Link>
            <Link href="/schools" className="hover:text-white transition-colors">
              Ekskul Sekolah
            </Link>
            <Link href="/regions" className="hover:text-white transition-colors">
              19 Wilayah Sumbar
            </Link>
          </div>

          {/* Col 2: Ekosistem & Verifikasi */}
          <div className="flex flex-col gap-2.5 text-xs">
            <span className="font-heading font-bold text-white uppercase tracking-wider text-sm mb-1">
              Turnamen &amp; Rating
            </span>
            <Link href="/tournaments" className="hover:text-white transition-colors">
              Turnamen Aktif
            </Link>
            <Link href="/me/organizer" className="hover:text-white transition-colors">
              Workspace Event Organizer
            </Link>
            <Link href="/leaderboard" className="hover:text-white transition-colors">
              Papan Peringkat OVR
            </Link>
            <Link href="/rating-rules" className="hover:text-white transition-colors">
              Ketentuan &amp; Formula Rating
            </Link>
            <Link href="/explore" className="hover:text-white transition-colors">
              Jelajah Direktori
            </Link>
            <Link href="/games" className="hover:text-white transition-colors">
              Katalog Game
            </Link>
            <Link href="/news" className="hover:text-white transition-colors">
              Warta &amp; Berita
            </Link>
            <Link href="/verify" className="hover:text-white transition-colors">
              Cek Keaslian ESPORT ID
            </Link>
            <Link
              href="/verification-standard"
              className="text-[#D4AF37] hover:text-[#FDE68A] transition-colors flex items-center gap-1.5 font-semibold"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Standar Verifikasi</span>
            </Link>
            <Link href="/how-it-works" className="hover:text-white transition-colors">
              Cara Kerja
            </Link>
          </div>

          {/* Col 3: Bantuan & Legal */}
          <div className="flex flex-col gap-2.5 text-xs">
            <span className="font-heading font-bold text-white uppercase tracking-wider text-sm mb-1">
              Bantuan &amp; Legal
            </span>
            <Link href="/about" className="hover:text-white transition-colors">
              Tentang ESPORT SUMBAR
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors">
              Hubungi Kami
            </Link>
            <Link href="/faq" className="hover:text-white transition-colors">
              Pertanyaan Umum (FAQ)
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Kebijakan Privasi (UU PDP)
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Syarat &amp; Ketentuan
            </Link>
            <Link href="/content-policy" className="hover:text-white transition-colors">
              Kebijakan Konten
            </Link>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-8 border-t border-[#242456] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#8E97B4]">
          <p>{`© ${CURRENT_YEAR} ESPORT SUMBAR. Seluruh hak cipta dilindungi.`}</p>
          <div>
            <OwnershipNote variant="short" />
          </div>
        </div>
      </div>
    </footer>
  );
}
