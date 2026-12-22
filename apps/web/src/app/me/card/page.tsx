import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  ShieldCheck,
  Edit3,
  Lock,
  Network,
  ArrowUpRight,
  Trophy,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { EsportCard } from "@/components/card/EsportCard";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import { getUserEcosystem } from "@/lib/services/relations";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export const metadata: Metadata = {
  title: "Kartu ESPORT ID Saya | ESPORT SUMBAR",
  description:
    "Lihat kartu kolektor 5:7 Marawa Monolith resmi Anda, kelola profil terhubung, dan pantau status verifikasi di ESPORT SUMBAR.",
};

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "Event Organizer",
};

const VERIFICATION_COPY: Record<string, { label: string; tone: string }> = {
  verified: { label: "Terverifikasi Emas", tone: "text-[#D8A93A]" },
  submitted: { label: "Menunggu Telaah", tone: "text-[#E59A2D]" },
  under_review: { label: "Sedang Ditelaah", tone: "text-[#E59A2D]" },
  revision_requested: { label: "Perlu Revisi Berkas", tone: "text-[#FF6B63]" },
  rejected: { label: "Ditolak (Ajukan Ulang)", tone: "text-[#FF6B63]" },
  suspended: { label: "Ditangguhkan", tone: "text-[#FF6B63]" },
  unverified: { label: "Belum Terverifikasi", tone: "text-[#A8ABB6]" },
};

export default async function MyCardPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/card");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length === 0) {
    redirect("/onboarding");
  }

  const active =
    (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];

  const [detail, eco] = await Promise.all([
    active.slug
      ? getPublicProfileBySlug(active.slug, authData.user.id).catch(() => null)
      : Promise.resolve(null),
    getUserEcosystem(active.id).catch(() => ({
      incomingPending: [],
      outgoingPending: [],
      active: [],
      history: [],
    })),
  ]);

  const ecoMappedRelations = eco.active.map((item) => ({
    id: item.id,
    roleInRelation: item.relationType,
    status: item.status,
    targetProfile: {
      id: item.otherProfile.id,
      displayName: item.otherProfile.displayName,
      ign: item.otherProfile.ign,
      avatarUrl: item.otherProfile.avatarUrl,
      slug: item.otherProfile.slug,
      entityType: item.otherProfile.entityType,
      rarityTier: item.otherProfile.rarityTier,
      verificationStatus: item.otherProfile.verificationStatus,
    },
  }));

  const mergedProfileForCard = detail
    ? {
        ...detail,
        relations:
          detail.relations && detail.relations.length > 0
            ? detail.relations
            : ecoMappedRelations,
      }
    : {
        ...active,
        relations: ecoMappedRelations,
      };

  const cardItem = mapProfileToCardVariantItem(mergedProfileForCard);
  const isVerified = active.verificationStatus === "verified";
  const hasRelations = eco.active.length > 0;
  const verCopy =
    VERIFICATION_COPY[active.verificationStatus] || VERIFICATION_COPY.unverified;

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={true}
        isVerified={isVerified}
        hasRelations={hasRelations}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN MARAWA MONOLITH CARD SHOWCASE            */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            {/* Multi-Profile Switcher Strip */}
            {managed.length > 1 && (
              <div className="pb-6 mb-8 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {managed.map((mp) => {
                    const isCurrent = mp.id === active.id;
                    return (
                      <Link
                        key={mp.id}
                        href={`/me/card?profile=${mp.id}`}
                        className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                          isCurrent
                            ? "bg-[#13151C] border-[#D91147] text-[#F7F6F2]"
                            : "border-white/14 text-[#A8ABB6] hover:text-white hover:border-white/30"
                        }`}
                      >
                        <span>{mp.displayName}</span>
                        <span className="font-mono text-[10px] text-[#D8A93A] uppercase">
                          {ENTITY_LABELS[mp.entityType] || mp.entityType}
                        </span>
                      </Link>
                    );
                  })}
                </div>
                <Link
                  href="/onboarding?mode=org"
                  className="text-xs font-bold text-[#D8A93A] hover:text-white inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Profil Organisasi</span>
                </Link>
              </div>
            )}

            {/* Asymmetric 12-Col Showcase */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left 5 Cols: Physical Collector Card Stage */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <EsportCard
                  type={cardItem.type}
                  rarity={cardItem.rarity}
                  verification={cardItem.verification}
                  data={cardItem.data}
                  size="lg"
                  interactive={true}
                  enableGyroscope={true}
                />
                <p className="mt-4 text-[11px] font-mono uppercase tracking-widest text-[#A8ABB6] text-center">
                  Klik kartu untuk membalik dan melihat QR Verifikasi Publik
                </p>
              </div>

              {/* Right 7 Cols: Identity Telemetry & Actions */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                    Tahap 01 / Kartu Identitas Digital Resmi
                  </span>
                  <h1 className="font-heading text-4xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1">
                    {active.displayName}
                  </h1>
                  <p className="text-sm text-[#A8ABB6] mt-2 leading-relaxed max-w-xl">
                    Kartu 5:7 Marawa Monolith adalah kredensial resmi Anda di seluruh turnamen,
                    daftar roster, dan direktori 19 wilayah Sumatera Barat.
                  </p>
                </div>

                {/* Divided Hairline Telemetry Ledger */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 border-y border-white/12 divide-y sm:divide-y-0 sm:divide-x divide-white/12 py-4">
                  <div className="py-2 sm:py-0 sm:pr-4">
                    <dt className="text-[10px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                      ESPORT ID
                    </dt>
                    <dd className="text-xs sm:text-sm font-mono font-bold text-[#D8A93A] mt-1 break-all">
                      {active.esportId || "MENUNGGU"}
                    </dd>
                  </div>
                  <div className="py-2 sm:py-0 sm:px-4">
                    <dt className="text-[10px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                      Tier Material
                    </dt>
                    <dd className="text-xs sm:text-sm font-heading font-black uppercase text-[#F7F6F2] mt-1">
                      {cardItem.rarity}
                    </dd>
                  </div>
                  <div className="py-2 sm:py-0 sm:px-4">
                    <dt className="text-[10px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                      Verifikasi
                    </dt>
                    <dd className={`text-xs sm:text-sm font-bold mt-1 ${verCopy.tone}`}>
                      {verCopy.label}
                    </dd>
                  </div>
                  <div className="py-2 sm:py-0 sm:pl-4">
                    <dt className="text-[10px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                      Kelengkapan
                    </dt>
                    <dd className="text-xs sm:text-sm font-mono font-bold text-[#F7F6F2] tabular-nums mt-1">
                      {active.completenessScore}%
                    </dd>
                  </div>
                </dl>

                {/* Primary & Editorial Quick Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/${active.entityType}/${active.slug}`}
                    className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Buka Halaman Profil Publik</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/me/edit?profile=${active.id}`}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg border border-white/24 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit Profil</span>
                  </Link>
                  <Link
                    href={`/me/verification?profile=${active.id}`}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg border border-[#D8A93A]/50 hover:bg-[#D8A93A]/15 text-xs font-bold text-[#D8A93A] inline-flex items-center gap-2 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isVerified ? "Status Verifikasi" : "Ajukan Verifikasi"}</span>
                  </Link>
                  <Link
                    href={`/me/privacy?profile=${active.id}`}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg border border-white/16 hover:border-white/40 text-xs font-semibold text-[#A8ABB6] hover:text-white inline-flex items-center gap-2 transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Privasi Data</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE CAREER & NEXT-STEP LAUNCHPAD       */}
        {/* =============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#111216]/16">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                  Aktivasi Karier &amp; Kredensial
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1">
                  Tindak Lanjut Kartu Anda
                </h2>
              </div>
              <Link
                href="/onboarding?mode=org"
                className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Daftarkan Organisasi Baru</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#111216]/14 border-b border-[#111216]/14">
              {/* Column 1: Verification */}
              <div className="py-6 md:pr-7 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-[#B80D3B]">01 / VERIFIKASI</span>
                    {isVerified ? (
                      <CheckCircle2 className="w-4 h-4 text-[#116B42]" />
                    ) : active.verificationStatus === "submitted" ||
                      active.verificationStatus === "under_review" ? (
                      <Clock className="w-4 h-4 text-[#8A6208]" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#B80D3B]" />
                    )}
                  </div>
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Verifikasi 1 Pintu Resmi
                  </h3>
                  <p className="text-xs text-[#4E5260] mt-1.5 leading-relaxed">
                    {isVerified
                      ? "Segel Emas Anda aktif. Tier Elite 24K Gold dan Legend terbuka penuh seiring kenaikan OVR."
                      : "Unggah bukti akun in-game atau surat non-KTP agar kartu Anda bisa naik ke tier Elite dan Legend."}
                  </p>
                </div>
                <Link
                  href={`/me/verification?profile=${active.id}`}
                  className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
                >
                  <span>{isVerified ? "Lihat Detail Lencana" : "Ajukan Verifikasi Sekarang"}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Column 2: Ecosystem */}
              <div className="py-6 md:px-7 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-[#B80D3B]">02 / EKOSISTEM</span>
                    <Network className="w-4 h-4 text-[#111216]" />
                  </div>
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Koneksi Aktif ({eco.active.length})
                  </h3>
                  <p className="text-xs text-[#4E5260] mt-1.5 leading-relaxed">
                    {eco.incomingPending.length > 0
                      ? `Ada ${eco.incomingPending.length} permintaan koneksi masuk yang menunggu keputusan Anda.`
                      : "Hubungkan kartu Anda ke Tim, Pelatih, Komunitas, Venue, UKM Kampus, atau Ekskul Sekolah."}
                  </p>
                </div>
                <Link
                  href={`/me/ecosystem?profile=${active.id}`}
                  className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
                >
                  <span>Kelola Pusat Ekosistem</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Column 3: Tournaments */}
              <div className="py-6 md:pl-7 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-[#B80D3B]">03 / KOMPETISI</span>
                    <Trophy className="w-4 h-4 text-[#8A6208]" />
                  </div>
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    {active.entityType === "organizer"
                      ? "Workspace EO & Turnamen"
                      : "Turnamen & Rating ESBR"}
                  </h3>
                  <p className="text-xs text-[#4E5260] mt-1.5 leading-relaxed">
                    {active.entityType === "organizer"
                      ? "Buat turnamen dengan klasifikasi lengkap, verifikasi peserta, dan publikasikan skor resmi."
                      : "Ikuti turnamen terdaftar di Sumatera Barat untuk mengumpulkan poin ESBR dan menaikkan OVR."}
                  </p>
                </div>
                <Link
                  href={active.entityType === "organizer" ? "/me/organizer" : "/tournaments"}
                  className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
                >
                  <span>
                    {active.entityType === "organizer"
                      ? "Buka EO Workspace"
                      : "Jelajahi Turnamen Aktif"}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
