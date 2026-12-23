"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo, OwnershipNote } from "@/components/brand";
import { MarawaTopRule } from "@/components/motion/EditorialMotion";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

const CURRENT_YEAR = 2026;

function InstagramBrandIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function WhatsAppBrandIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

function MailBrandIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2.5" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="relative w-full bg-[#0B0C10] border-t border-white/10 text-[#A8ABB6] font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 lg:pb-10 flex flex-col gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column (5 cols): Lockup, 1-line identity, Minimalist Tactile Icon Triggers */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <BrandLogo variant="lockup" size="md" withLink={true} />

            <p className="text-sm text-[#A8ABB6] max-w-sm leading-relaxed">
              Identitas digital ESPORT ID, direktori 8 entitas, turnamen resmi, dan rating ESBR
              untuk 19 wilayah Sumatera Barat.
            </p>

            {/* Minimalist Brand Channel Icon Buttons (Instagram, WhatsApp, Email only) */}
            <div
              className="flex items-center gap-3 pt-1"
              aria-label="Kanal resmi ESPORT SUMBAR"
            >
              <a
                href={BRAND_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram ESPORT SUMBAR (${BRAND_CONTACT.instagramHandle})`}
                title={`Instagram ${BRAND_CONTACT.instagramHandle}`}
                className="group relative w-11 h-11 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#D91147]/70 hover:bg-[#D91147]/15 text-[#F7F6F2] hover:text-[#FF4D79] flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <InstagramBrandIcon className="w-[19px] h-[19px]" />
              </a>

              <a
                href={BRAND_CONTACT.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ESPORT SUMBAR (${BRAND_CONTACT.whatsappDisplay})`}
                title={`WhatsApp ${BRAND_CONTACT.whatsappDisplay}`}
                className="group relative w-11 h-11 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#2BB673]/70 hover:bg-[#2BB673]/15 text-[#F7F6F2] hover:text-[#34D399] flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <WhatsAppBrandIcon className="w-[19px] h-[19px]" />
              </a>

              <a
                href={BRAND_CONTACT.emailHref}
                aria-label={`Email ESPORT SUMBAR (${BRAND_CONTACT.email})`}
                title={`Email ${BRAND_CONTACT.email}`}
                className="group relative w-11 h-11 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#D8A93A]/70 hover:bg-[#D8A93A]/15 text-[#F7F6F2] hover:text-[#D8A93A] flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <MailBrandIcon className="w-[19px] h-[19px]" />
              </a>
            </div>
          </div>

          {/* 3 Clean Navigation Columns (7 cols) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
            {/* Col 1: Ekosistem */}
            <nav aria-label="Navigasi Ekosistem" className="flex flex-col gap-2.5">
              <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-sm pb-2 border-b border-white/10">
                Ekosistem
              </span>
              <Link href="/explore" className="hover:text-white transition-colors py-0.5">
                Jelajah 8 Entitas
              </Link>
              <Link href="/players" className="hover:text-white transition-colors py-0.5">
                Atlet / Pemain
              </Link>
              <Link href="/teams" className="hover:text-white transition-colors py-0.5">
                Tim Esport
              </Link>
              <Link href="/coaches" className="hover:text-white transition-colors py-0.5">
                Pelatih
              </Link>
              <Link href="/tournaments" className="hover:text-white transition-colors py-0.5">
                Turnamen
              </Link>
              <Link href="/leaderboard" className="hover:text-white transition-colors py-0.5">
                Papan Peringkat OVR
              </Link>
            </nav>

            {/* Col 2: Informasi */}
            <nav aria-label="Navigasi Informasi" className="flex flex-col gap-2.5">
              <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-sm pb-2 border-b border-white/10">
                Informasi
              </span>
              <Link href="/regions" className="hover:text-white transition-colors py-0.5">
                19 Wilayah Sumbar
              </Link>
              <Link href="/games" className="hover:text-white transition-colors py-0.5">
                Katalog Game
              </Link>
              <Link href="/news" className="hover:text-white transition-colors py-0.5">
                Berita &amp; Agenda
              </Link>
              <Link href="/rating-rules" className="hover:text-white transition-colors py-0.5">
                Aturan Rating ESBR
              </Link>
              <Link href="/verify" className="hover:text-white transition-colors py-0.5">
                Cek Keaslian ESPORT ID
              </Link>
              <Link href="/how-it-works" className="hover:text-white transition-colors py-0.5">
                Alur Pendaftaran
              </Link>
            </nav>

            {/* Col 3: Legal & Privasi */}
            <nav
              aria-label="Navigasi Legal dan Privasi"
              className="col-span-2 sm:col-span-1 flex flex-col gap-2.5"
            >
              <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-sm pb-2 border-b border-white/10">
                Legal &amp; Privasi
              </span>
              <Link href="/about" className="hover:text-white transition-colors py-0.5">
                Tentang Kami
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors py-0.5">
                Hubungi Kami
              </Link>
              <Link href="/faq" className="hover:text-white transition-colors py-0.5">
                FAQ
              </Link>
              <Link
                href="/verification-standard"
                className="text-[#D8A93A] hover:text-white transition-colors inline-flex items-center gap-1.5 font-bold py-0.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Standar Verifikasi</span>
              </Link>
              <Link href="/privacy" className="hover:text-white transition-colors py-0.5">
                Kebijakan Privasi
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors py-0.5">
                Syarat &amp; Ketentuan
              </Link>
              <Link href="/content-policy" className="hover:text-white transition-colors py-0.5">
                Kebijakan Konten
              </Link>
            </nav>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#8B8F9C]">
          <span>{`\u00A9 ${CURRENT_YEAR} ESPORT SUMBAR. Hak cipta dilindungi.`}</span>
          <OwnershipNote />
        </div>
      </div>

      {/* Closing Marawa Heritage Hairline Anchor */}
      <MarawaTopRule />
    </footer>
  );
}
