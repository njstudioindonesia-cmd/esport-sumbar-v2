import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  Edit3,
  Lock,
  Network,
  ArrowUpRight,
  Trophy,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Monitor,
  Sparkles,
} from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { WorkspaceFreshSync } from "@/components/journey/WorkspaceFreshSync";
import { EsportCard } from "@/components/card/EsportCard";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import { getUserEcosystem } from "@/lib/services/relations";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { requiresAdminApproval } from "@/lib/security/hardening";
import { AddTeamDivisionButton } from "@/components/team/AddTeamDivisionModal";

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
  searchParams: Promise<{ profile?: string; addDivision?: string }>;
}) {
  await connection();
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

  const teamSourceForModal =
    active.entityType === "team"
      ? active
      : managed.find((p) => p.entityType === "team") || null;

  const activeClubGroupId = teamSourceForModal
    ? teamSourceForModal.teamGroupId || teamSourceForModal.id
    : null;

  const existingClubDivisions = teamSourceForModal
    ? managed
        .filter(
          (p) =>
            p.entityType === "team" &&
            (p.teamGroupId || p.id) === activeClubGroupId
        )
        .map((d) => ({
          id: d.id,
          mainGameId: d.mainGameId,
          mainGameName: d.mainGameName,
          mainGameShort: d.mainGameShort,
          slug: d.slug,
        }))
    : [];

  const shouldAutoOpenDivisionModal = Boolean(
    sp.addDivision === "1" && teamSourceForModal
  );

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
        specialCardType: detail.specialCardType ?? active.specialCardType,
        specialCardLabel: detail.specialCardLabel ?? active.specialCardLabel,
        specialCardGrantedAt: detail.specialCardGrantedAt ?? active.specialCardGrantedAt,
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
  const activeSpecialMeta = cardItem.data.specialCard?.type
    ? getSpecialCardMeta(cardItem.data.specialCard.type)
    : null;
  const isVerified = active.verificationStatus === "verified";
  const hasRelations = eco.active.length > 0;
  const verCopy =
    VERIFICATION_COPY[active.verificationStatus] || VERIFICATION_COPY.unverified;
  const isApprovalTrackedOrg = requiresAdminApproval(active.entityType);
  const isApprovedOrg = active.approvalStatus === "approved";
  const isPendingOrg = active.approvalStatus === "pending_approval";
  const isRejectedOrg = active.approvalStatus === "rejected";

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={true}
        isVerified={isVerified}
        hasRelations={hasRelations}
        activeProfileId={active.id}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN MARAWA MONOLITH CARD SHOWCASE            */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            {/* Multi-Profile Switcher Strip */}
            {(managed.length > 1 || Boolean(teamSourceForModal)) && (
              <div className="pb-6 mb-8 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {managed.map((mp) => {
                    const isCurrent = mp.id === active.id;
                    const teamGameBadge =
                      mp.entityType === "team"
                        ? mp.mainGameShort || mp.divisionLabel || mp.mainGameName
                        : null;
                    const statusDotClass =
                      mp.verificationStatus === "verified"
                        ? "bg-[#D8A93A]"
                        : mp.verificationStatus === "submitted" ||
                          mp.verificationStatus === "under_review"
                        ? "bg-[#E59A2D]"
                        : mp.verificationStatus === "revision_requested" ||
                          mp.verificationStatus === "rejected" ||
                          mp.verificationStatus === "suspended"
                        ? "bg-[#FF6B63]"
                        : "bg-[#6B7280]";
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
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`}
                          aria-hidden="true"
                        />
                        <span>{mp.displayName}</span>
                        {teamGameBadge && (
                          <span className="px-1.5 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/50 font-mono text-[10px] font-bold text-[#FF8CA8] uppercase">
                            {teamGameBadge}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-[#D8A93A] uppercase">
                          {ENTITY_LABELS[mp.entityType] || mp.entityType}
                        </span>
                      </Link>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {teamSourceForModal && (
                    <AddTeamDivisionButton
                      sourceTeamProfileId={teamSourceForModal.id}
                      teamDisplayName={teamSourceForModal.displayName}
                      existingDivisions={existingClubDivisions}
                      autoOpen={shouldAutoOpenDivisionModal}
                      label="Tambah Divisi Game"
                      variant="gold"
                      className="min-h-[40px]"
                    />
                  )}
                  <Link
                    href="/onboarding?mode=org"
                    className="text-xs font-bold text-[#D8A93A] hover:text-white inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Profil Organisasi</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Status Persetujuan Admin Organisasi / EO / Venue (Live DB Sync) */}
            {isApprovalTrackedOrg && (
              <div className="mb-8">
                {isApprovedOrg && (
                  <div className="p-4 sm:p-5 rounded-xl border border-[#2BB673]/40 bg-[#0F241B] text-[#E6F7EF]">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#34D399] block">
                          Disetujui Admin ESPORT SUMBAR
                        </span>
                        <p className="text-xs sm:text-sm text-[#E6F7EF] mt-0.5 leading-relaxed">
                          {active.entityType === "organizer"
                            ? `Profil Event Organizer ${active.displayName} sudah aktif. Gunakan tombol Buat Turnamen Baru di bawah atau buka Workspace EO pada bagian Tindak Lanjut.`
                            : active.entityType === "venue"
                            ? `Profil Venue ${active.displayName} sudah aktif di direktori publik. Gunakan tombol Kelola Zona PC & Booking di bawah untuk mengatur tarif dan jadwal arena.`
                            : `Profil ${ENTITY_LABELS[active.entityType] || "Organisasi"} ${active.displayName} telah disetujui dan tampil aktif di direktori publik.`}
                        </p>
                        {active.approvalNotes && (
                          <p className="text-[11px] text-[#9EE5C5] mt-1 font-mono">
                            Catatan Admin: {active.approvalNotes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {isPendingOrg && (
                  <div className="p-4 sm:p-5 rounded-xl border border-[#D8A93A]/45 bg-[#1D1910] text-[#F7F6F2] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <Clock className="w-5 h-5 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#D8A93A] block">
                          Menunggu Persetujuan Admin ESPORT SUMBAR
                        </span>
                        <p className="text-xs text-[#E5E7EB] mt-0.5 leading-relaxed">
                          Pengajuan {ENTITY_LABELS[active.entityType] || "organisasi"} sedang ditinjau
                          oleh administrator. Jika Admin baru saja menyetujui, klik tombol di kanan untuk
                          menyegarkan status langsung.
                        </p>
                      </div>
                    </div>
                    <WorkspaceFreshSync
                      profileId={active.id}
                      expectedApprovalStatus={active.approvalStatus}
                      showManualButton={true}
                      buttonLabel="Periksa Status Persetujuan"
                    />
                  </div>
                )}

                {isRejectedOrg && (
                  <div className="p-4 sm:p-5 rounded-xl border border-[#D92D20]/45 bg-[#241215] text-[#FCA5A5]">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-[#FF6B63] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF6B63] block">
                          Pengajuan Organisasi Memerlukan Perbaikan
                        </span>
                        <p className="text-xs text-[#FECACA] mt-0.5 leading-relaxed">
                          {active.approvalNotes ||
                            "Silakan perbarui kelengkapan data melalui tombol Edit Profil di bawah agar Admin dapat meninjau kembali."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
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
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <h1 className="font-heading text-4xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2]">
                      {active.displayName}
                    </h1>
                    {active.entityType === "team" &&
                      (active.mainGameShort || active.mainGameName) && (
                        <span className="px-2.5 py-1 rounded-md bg-[#D91147]/20 border border-[#D91147]/55 font-mono text-xs font-bold uppercase text-[#FF8CA8]">
                          Divisi {active.mainGameName || active.mainGameShort}
                        </span>
                      )}
                  </div>
                  <p className="text-sm text-[#A8ABB6] mt-2 leading-relaxed max-w-xl">
                    {active.entityType === "team"
                      ? `Kartu 5:7 Marawa Monolith khusus divisi ${active.mainGameName || "Esport"}. Setiap divisi game memiliki roster anggota dan rating ESBR OVR independen.`
                      : "Kartu 5:7 Marawa Monolith adalah kredensial resmi Anda di seluruh turnamen, daftar roster, dan direktori 19 wilayah Sumatera Barat."}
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
                      {activeSpecialMeta ? (
                        <span
                          className="inline-flex items-center gap-1"
                          style={{ color: activeSpecialMeta.primaryAccent }}
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{activeSpecialMeta.name.toUpperCase()}</span>
                        </span>
                      ) : (
                        cardItem.rarity
                      )}
                    </dd>
                    {activeSpecialMeta && (
                      <span className="text-[10px] font-mono text-[#A8ABB6] uppercase block truncate mt-0.5">
                        {cardItem.data.specialCard?.label || activeSpecialMeta.defaultSubLabel}
                      </span>
                    )}
                  </div>
                  <div className="py-2 sm:py-0 sm:px-4">
                    <dt className="text-[10px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                      {isApprovalTrackedOrg ? "Status Admin / Lencana" : "Verifikasi"}
                    </dt>
                    <dd className={`text-xs sm:text-sm font-bold mt-1 ${isApprovalTrackedOrg && isApprovedOrg && !isVerified ? "text-[#34D399]" : verCopy.tone}`}>
                      {isApprovalTrackedOrg
                        ? isPendingOrg
                          ? "Menunggu ACC Admin"
                          : isRejectedOrg
                          ? "Perlu Perbaikan"
                          : isVerified
                          ? "Disetujui & Emas"
                          : "Disetujui Admin"
                        : verCopy.label}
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
                  {active.entityType === "organizer" && isApprovedOrg && (
                    <Link
                      href={`/me/organizer/tournaments/new?org=${active.id}`}
                      className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <Trophy className="w-4 h-4" />
                      <span>Buat Turnamen Baru</span>
                    </Link>
                  )}
                  {active.entityType === "venue" && (
                    <Link
                      href={`/me/venue?venue=${active.id}`}
                      className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <Monitor className="w-4 h-4" />
                      <span>Kelola Zona PC &amp; Booking</span>
                    </Link>
                  )}
                  <Link
                    href={`/${active.entityType}/${active.slug}`}
                    className={`min-h-[46px] px-5 py-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                      (active.entityType === "organizer" && isApprovedOrg) ||
                      active.entityType === "venue"
                        ? "border border-white/24 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-[#F7F6F2]"
                        : "bg-[#D91147] hover:bg-[#B80D3B] text-white"
                    }`}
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
              {managed.length <= 1 && (
                <Link
                  href="/onboarding?mode=org"
                  className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Daftarkan Organisasi Baru</span>
                </Link>
              )}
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

              {/* Column 3: Tournaments / EO Workspace */}
              <div className="py-6 md:pl-7 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-[#B80D3B]">
                      03 / KOMPETISI
                    </span>
                    <Trophy className="w-4 h-4 text-[#8A6208]" />
                  </div>
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    {active.entityType === "organizer"
                      ? "Workspace EO & Turnamen"
                      : active.entityType === "venue"
                      ? "Kolaborasi Turnamen Arena"
                      : "Turnamen & Rating ESBR"}
                  </h3>
                  <p className="text-xs text-[#4E5260] mt-1.5 leading-relaxed">
                    {active.entityType === "organizer"
                      ? isApprovedOrg
                        ? "Kelola seluruh turnamen aktif, verifikasi pendaftar, dan input skor rating ESBR dari Workspace EO."
                        : "Pantau status persetujuan EO dan kelola persiapan turnamen Anda di Workspace Event Organizer."
                      : active.entityType === "venue"
                      ? "Jelajahi agenda turnamen aktif di Sumatera Barat dan jalin kolaborasi lokasi arena dengan Event Organizer."
                      : "Ikuti turnamen terdaftar di Sumatera Barat untuk mengumpulkan poin ESBR dan menaikkan OVR."}
                  </p>
                </div>
                <Link
                  href={active.entityType === "organizer" ? "/me/organizer" : "/tournaments"}
                  className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
                >
                  <span>
                    {active.entityType === "organizer"
                      ? "Buka Workspace EO"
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
