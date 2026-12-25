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
    <footer className="relative w-full bg-[#0B0C10] border-t border-white/[0.08] text-[#A8ABB6] font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-14 pb-24 lg:pb-10 flex flex-col gap-6 lg:gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
          {/* Brand Column (5 cols): Lockup, crisp 1-line identity, Minimalist Official Channel Triggers */}
          <div className="lg:col-span-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:flex-col lg:items-start lg:justify-start lg:gap-4">
            <BrandLogo
              variant="lockup"
              size="md"
              withLink={true}
              className="lg:order-1 [&_img]:w-[116px] sm:[&_img]:w-[136px] lg:[&_img]:w-[145px]"
            />

            {/* Minimalist Brand Channel Icon Buttons (Instagram, WhatsApp, Email only) */}
            <div
              className="flex items-center gap-2 lg:gap-3 lg:order-3"
              aria-label="Kanal resmi ESPORT SUMBAR"
            >
              <a
                href={BRAND_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram ESPORT SUMBAR (${BRAND_CONTACT.instagramHandle})`}
                title={`Instagram ${BRAND_CONTACT.instagramHandle}`}
                className="group relative w-11 h-11 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#D91147]/70 hover:bg-[#D91147]/15 text-[#F7F6F2] hover:text-[#FF4D79] flex items-center justify-center transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <InstagramBrandIcon className="w-[18px] h-[18px]" />
              </a>

              <a
                href={BRAND_CONTACT.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ESPORT SUMBAR (${BRAND_CONTACT.whatsappDisplay})`}
                title={`WhatsApp ${BRAND_CONTACT.whatsappDisplay}`}
                className="group relative w-11 h-11 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#2BB673]/70 hover:bg-[#2BB673]/15 text-[#F7F6F2] hover:text-[#34D399] flex items-center justify-center transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <WhatsAppBrandIcon className="w-[18px] h-[18px]" />
              </a>

              <a
                href={BRAND_CONTACT.emailHref}
                aria-label={`Email ESPORT SUMBAR (${BRAND_CONTACT.email})`}
                title={`Email ${BRAND_CONTACT.email}`}
                className="group relative w-11 h-11 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#D8A93A]/70 hover:bg-[#D8A93A]/15 text-[#F7F6F2] hover:text-[#D8A93A] flex items-center justify-center transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A93A]"
              >
                <MailBrandIcon className="w-[18px] h-[18px]" />
              </a>
            </div>

            <p className="w-full lg:w-auto lg:order-2 text-xs sm:text-sm text-[#A8ABB6] max-w-sm leading-snug lg:leading-relaxed">
              Pusat identitas, turnamen, dan rating esport 19 wilayah Sumbar.
            </p>
          </div>

          {/* 3 Clean Navigation Columns (7 cols) - compact mobile grid, spacious desktop columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-6 lg:gap-8 text-xs sm:text-[13px]">
            {/* Col 1: Ekosistem */}
            <nav aria-label="Navigasi Ekosistem" className="flex flex-col">
              <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-[13px] sm:text-sm pb-1.5 mb-2.5 border-b border-white/[0.09]">
                Ekosistem
              </span>
              <div className="flex flex-col space-y-2">
                <Link href="/explore" className="hover:text-white transition-colors leading-snug">
                  Jelajah 8 Entitas
                </Link>
                <Link href="/players" className="hover:text-white transition-colors leading-snug">
                  Atlet / Pemain
                </Link>
                <Link href="/teams" className="hover:text-white transition-colors leading-snug">
                  Tim Esport
                </Link>
                <Link href="/coaches" className="hover:text-white transition-colors leading-snug">
                  Pelatih
                </Link>
                <Link href="/tournaments" className="hover:text-white transition-colors leading-snug">
                  Turnamen
                </Link>
                <Link href="/leaderboard" className="hover:text-white transition-colors leading-snug">
                  Papan Peringkat OVR
                </Link>
              </div>
            </nav>

            {/* Col 2: Informasi */}
            <nav aria-label="Navigasi Informasi" className="flex flex-col">
              <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-[13px] sm:text-sm pb-1.5 mb-2.5 border-b border-white/[0.09]">
                Informasi
              </span>
              <div className="flex flex-col space-y-2">
                <Link href="/regions" className="hover:text-white transition-colors leading-snug">
                  19 Wilayah Sumbar
                </Link>
                <Link href="/games" className="hover:text-white transition-colors leading-snug">
                  Katalog Game
                </Link>
                <Link href="/news" className="hover:text-white transition-colors leading-snug">
                  Berita &amp; Agenda
                </Link>
                <Link href="/rating-rules" className="hover:text-white transition-colors leading-snug">
                  Aturan Rating ESBR
                </Link>
                <Link href="/verify" className="hover:text-white transition-colors leading-snug">
                  Cek Keaslian ESPORT ID
                </Link>
                <Link href="/how-it-works" className="hover:text-white transition-colors leading-snug">
                  Alur Pendaftaran
                </Link>
              </div>
            </nav>

            {/* Col 3: Legal & Privasi */}
            <nav
              aria-label="Navigasi Legal dan Privasi"
              className="col-span-2 sm:col-span-1 flex flex-col"
            >
              <span className="font-heading font-extrabold text-[#F7F6F2] uppercase tracking-wider text-[13px] sm:text-sm pb-1.5 mb-2.5 border-b border-white/[0.09]">
                Legal &amp; Privasi
              </span>
              <div className="grid grid-cols-2 sm:flex sm:flex-col gap-x-5 gap-y-2 sm:gap-y-0 sm:space-y-2">
                <Link href="/about" className="hover:text-white transition-colors leading-snug">
                  Tentang Kami
                </Link>
                <Link href="/contact" className="hover:text-white transition-colors leading-snug">
                  Hubungi Kami
                </Link>
                <Link href="/faq" className="hover:text-white transition-colors leading-snug">
                  FAQ
                </Link>
                <Link
                  href="/verification-standard"
                  className="text-[#D8A93A] hover:text-white transition-colors inline-flex items-center gap-1.5 font-bold leading-snug"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Standar Verifikasi</span>
                </Link>
                <Link href="/privacy" className="hover:text-white transition-colors leading-snug">
                  Kebijakan Privasi
                </Link>
                <Link href="/terms" className="hover:text-white transition-colors leading-snug">
                  Syarat &amp; Ketentuan
                </Link>
                <Link href="/content-policy" className="hover:text-white transition-colors leading-snug">
                  Kebijakan Konten
                </Link>
              </div>
            </nav>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-4 lg:pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 lg:gap-4 text-[11px] sm:text-xs text-[#8B8F9C]">
          <span>{`\u00A9 ${CURRENT_YEAR} ESPORT SUMBAR. Hak cipta dilindungi.`}</span>
          <OwnershipNote />
        </div>
      </div>

      {/* Closing Marawa Heritage Hairline Anchor */}
      <MarawaTopRule />
    </footer>
  );
}
