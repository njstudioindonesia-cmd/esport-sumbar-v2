import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Calendar,
  MapPin,
  Gamepad2,
  User,
  Sparkles,
} from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";

export const instant = false;

interface VerifyPageProps {
  params: Promise<{ id: string }>;
}

function safeDecodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: VerifyPageProps): Promise<Metadata> {
  const { id } = await params;
  const decodedId = safeDecodeParam(id);
  const title = `Verifikasi Identitas: ${decodedId}`;
  const description = `Pemeriksaan keabsahan kartu identitas digital ${decodedId} pada pangkalan data resmi ESPORT SUMBAR.`;
  const canonicalPath = `/verify/${encodeURIComponent(decodedId)}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function VerifyPage({ params }: VerifyPageProps) {
  const { id } = await params;
  const decodedId = safeDecodeParam(id);
  const profile = await getPublicProfileBySlug(decodedId);

  const isVerified = profile?.verificationStatus === "verified";
  // NEVER fabricate a fake badge number when DB has none
  const badgeNo = isVerified ? profile?.verifiedBadgeNo || null : null;
  const specialMeta = profile?.specialCardType
    ? getSpecialCardMeta(profile.specialCardType)
    : null;

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 py-10 pb-24 lg:pb-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto w-full">
        <div className="mb-6">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8E97B4] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Periksa ESPORT ID Lain</span>
          </Link>
        </div>

        <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-hidden shadow-xl">
          <div
            className={`p-6 sm:p-8 border-b ${
              isVerified
                ? "bg-[#1D1A12] border-[#D4AF37]/40"
                : "bg-[#14143A] border-[#242456]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                    isVerified
                      ? "bg-[#0C0C26] text-[#D4AF37] border-[#D4AF37]/60"
                      : "bg-[#0C0C26] text-[#8E97B4] border-[#242456]"
                  }`}
                >
                  {isVerified ? (
                    <ShieldCheck className="w-7 h-7" />
                  ) : (
                    <AlertCircle className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-[#8E97B4] block">
                    Hasil Pemeriksaan Keaslian
                  </span>
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white uppercase">
                    {!profile
                      ? "Identitas Tidak Ditemukan"
                      : isVerified
                      ? "Identitas Terverifikasi Resmi"
                      : "Terdaftar (Belum Terverifikasi)"}
                  </h1>
                </div>
              </div>

              <span className="px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase bg-[#05051A] border border-[#242456] text-[#C8CEEA]">
                {profile ? profile.entityType : "TIDAK VALID"}
              </span>
            </div>
          </div>

          {profile ? (
            <div className="p-6 sm:p-8 flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#242456]">
                <div>
                  <span className="text-xs font-mono text-[#D4AF37] block mb-1">
                    {profile.esportId}
                  </span>
                  <div className="font-heading text-3xl font-bold text-white uppercase">
                    {profile.displayName}
                  </div>
                  {profile.ign && (
                    <div className="text-sm font-mono text-[#C8CEEA] mt-0.5">
                      IGN: <span className="text-white font-semibold">{profile.ign}</span>
                    </div>
                  )}
                </div>

                {badgeNo && (
                  <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#D4AF37]/50 text-left sm:text-right">
                    <span className="text-xs font-mono text-[#D4AF37] uppercase block">
                      Nomor Lencana Resmi
                    </span>
                    <span className="text-sm font-mono font-bold text-white block mt-0.5">
                      {badgeNo}
                    </span>
                  </div>
                )}
              </div>

              {specialMeta && (
                <div
                  className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    borderColor: `${specialMeta.primaryAccent}70`,
                    backgroundColor: `${specialMeta.primaryAccent}14`,
                  }}
                >
                  <div className="flex items-start gap-3">
                    <Sparkles
                      className="w-5 h-5 shrink-0 mt-0.5"
                      style={{ color: specialMeta.primaryAccent }}
                      aria-hidden="true"
                    />
                    <div>
                      <span
                        className="font-mono text-[11px] font-extrabold uppercase tracking-wider block"
                        style={{ color: specialMeta.primaryAccent }}
                      >
                        Edisi Kartu Khusus Hologram · Kasta #{specialMeta.kastaRank}
                      </span>
                      <div className="font-heading text-xl font-black uppercase text-white mt-0.5">
                        {specialMeta.name}
                      </div>
                      <p className="text-xs text-[#C8CEEA] mt-0.5">
                        {profile.specialCardLabel || specialMeta.defaultSubLabel} (Dianugerahkan
                        Resmi oleh Admin ESPORT SUMBAR)
                      </p>
                    </div>
                  </div>
                  <span
                    className="self-start sm:self-center px-2.5 py-1 rounded-md font-mono text-[10px] font-extrabold uppercase border shrink-0"
                    style={{
                      borderColor: `${specialMeta.primaryAccent}85`,
                      color: specialMeta.primaryAccent,
                      backgroundColor: "#0B0C10",
                    }}
                  >
                    {specialMeta.shortLabel}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-[#FF4D79] shrink-0" />
                  <div>
                    <span className="font-mono text-[#8E97B4] block">Wilayah</span>
                    <span className="text-white font-semibold text-sm">{profile.regionName}</span>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center gap-3">
                  <Gamepad2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <div>
                    <span className="font-mono text-[#8E97B4] block">Cabang Game</span>
                    <span className="text-white font-semibold text-sm">
                      {profile.mainGameName || "Multi-Game"}
                    </span>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center gap-3">
                  {specialMeta ? (
                    <Sparkles
                      className="w-4 h-4 shrink-0"
                      style={{ color: specialMeta.primaryAccent }}
                    />
                  ) : (
                    <User className="w-4 h-4 text-[#C8CEEA] shrink-0" />
                  )}
                  <div>
                    <span className="font-mono text-[#8E97B4] block">
                      {specialMeta ? "Edisi Kartu Khusus" : "Tier Kartu"}
                    </span>
                    <span
                      className="font-semibold text-sm uppercase"
                      style={{ color: specialMeta ? specialMeta.primaryAccent : "#FFFFFF" }}
                    >
                      {specialMeta ? specialMeta.name : profile.rarityTier || "Rookie"}
                    </span>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-[#2BB673] shrink-0" />
                  <div>
                    <span className="font-mono text-[#8E97B4] block">Status Verifikasi</span>
                    <span
                      className={`font-semibold text-sm ${
                        isVerified ? "text-[#2BB673]" : "text-[#D4AF37]"
                      }`}
                    >
                      {isVerified ? "Terverifikasi Aktif" : "Belum Terverifikasi"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href={`/${profile.entityType}/${profile.slug}`}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Buka Profil Publik</span>
                  <ExternalLink className="w-4 h-4" />
                </Link>
                <Link
                  href="/verification-standard"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Standar Verifikasi</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-10 text-center flex flex-col items-center gap-4">
              <p className="text-sm text-[#C8CEEA] max-w-md leading-relaxed">
                Kode <strong className="font-mono text-white">{decodedId}</strong>{" "}
                tidak ditemukan dalam pangkalan data aktif ESPORT SUMBAR.
              </p>
              <Link
                href="/explore"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <span>Jelajahi Direktori</span>
              </Link>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
