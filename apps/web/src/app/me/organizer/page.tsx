import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  PlusCircle,
  Trophy,
  ShieldCheck,
  Calendar,
  Users,
  Settings,
  ArrowUpRight,
  Clock,
  AlertCircle,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { WorkspaceFreshSync } from "@/components/journey/WorkspaceFreshSync";
import { createClient } from "@/lib/supabase/server";
import {
  getManagedProfilesForAccount,
  type ManagedProfileSummary,
} from "@/lib/services/managed-profiles";
import { listPublicTournaments, type TournamentSummary } from "@/lib/services/tournaments";
import { getUserEcosystem } from "@/lib/services/relations";

const EO_QUICK_GUIDE_STEPS = [
  {
    num: "01",
    title: "Aktivasi & Persetujuan Admin EO",
    description:
      "Daftarkan profil Event Organizer Anda dan tunggu persetujuan Admin ESPORT SUMBAR. Lanjutkan ke Verifikasi Emas EO untuk membuka turnamen ber-rating resmi.",
  },
  {
    num: "02",
    title: "Buat Turnamen & Klasifikasi",
    description:
      "Atur cabang game, tier turnamen, format bagan atau lobby Battle Royale, batas roster, hadiah, pertanyaan kustom, dan unggah poster turnamen.",
  },
  {
    num: "03",
    title: "Setujui Peserta & Input Skor untuk Rating Otomatis",
    description:
      "Tinjau peserta serta jawaban form kustom, input skor pertandingan, lalu finalisasi podium agar Rating ESBR pemain, tim, dan pelatih terhitung otomatis.",
  },
];

export default async function OrganizerHubPage() {
  await connection();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  if (!auth?.user) {
    redirect("/login?next=/me/organizer");
  }

  const managed = await getManagedProfilesForAccount(auth.user.id);
  const organizerProfiles: ManagedProfileSummary[] = managed.filter(
    (p) => p.entityType === "organizer"
  );
  const approvedOrgs = organizerProfiles.filter((o) => o.approvalStatus === "approved");
  const pendingOrgs = organizerProfiles.filter((o) => o.approvalStatus === "pending_approval");
  const hasApprovedEo = approvedOrgs.length > 0;
  const isVerified = managed.some((p) => p.verificationStatus === "verified");

  let hasRelations = false;
  if (managed[0]) {
    const eco = await getUserEcosystem(managed[0].id).catch(() => null);
    hasRelations = Boolean(eco && eco.active.length > 0);
  }

  const hostedLists = await Promise.all(
    organizerProfiles.map((org) =>
      listPublicTournaments({ organizerProfileId: org.id, limit: 30 })
    )
  );
  const myTournaments: TournamentSummary[] = hostedLists.flat();

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={managed.length > 0}
        isVerified={isVerified}
        hasRelations={hasRelations}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN MASTHEAD, 3-STEP GUIDE & EO LEDGER       */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  Event Organizer Workspace
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase text-[#F7F6F2] mt-1">
                  Manajemen Event &amp; Turnamen EO
                </h1>
                <p className="text-xs sm:text-sm text-[#A8ABB6] mt-1.5 max-w-2xl leading-relaxed">
                  Buat turnamen dengan klasifikasi lengkap, kelola pendaftaran tim atau pemain, dan
                  input skor pertandingan terhubung ke Rating ESBR otomatis.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/onboarding?mode=org&type=organizer"
                  className="min-h-[46px] px-4 py-2 rounded-lg border border-white/24 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <PlusCircle className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                  <span>Daftar Profil EO Baru</span>
                </Link>
                {organizerProfiles.length > 0 &&
                  (hasApprovedEo ? (
                    <Link
                      href="/me/organizer/tournaments/new"
                      className="min-h-[46px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <Trophy className="w-4 h-4" aria-hidden="true" />
                      <span>Buat Turnamen Baru</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Profil EO Anda masih menunggu persetujuan Admin ESPORT SUMBAR"
                      className="min-h-[46px] px-5 py-2 rounded-lg bg-white/10 border border-white/15 text-[#A8ABB6] text-xs font-bold inline-flex items-center gap-2 cursor-not-allowed"
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>Menunggu Persetujuan Admin EO</span>
                    </button>
                  ))}
              </div>
            </div>

            {/* FEEDBACK STATUS PERSETUJUAN ADMIN EO (LIVE) */}
            {organizerProfiles.length > 0 && hasApprovedEo && (
              <div className="p-4 sm:p-5 rounded-xl border border-[#2BB673]/40 bg-[#0F241B] text-[#E6F7EF] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#34D399] block">
                      Profil EO Disetujui Admin &bull; Siap Membuat Event
                    </span>
                    <p className="text-xs sm:text-sm text-[#E6F7EF] mt-0.5 leading-relaxed">
                      Profil Event Organizer{" "}
                      <strong className="text-white">
                        {approvedOrgs.map((o) => o.displayName).join(", ")}
                      </strong>{" "}
                      sudah disetujui Admin ESPORT SUMBAR. Anda sekarang dapat langsung membuat
                      Turnamen Open maupun mengajukan Turnamen Ber-Rating ESBR (Tier 1 sampai Tier 4).
                    </p>
                    {approvedOrgs[0]?.approvalNotes && (
                      <p className="text-[11px] text-[#9EE5C5] mt-1 font-mono">
                        Catatan Admin: {approvedOrgs[0].approvalNotes}
                      </p>
                    )}
                  </div>
                </div>
                <Link
                  href={`/me/organizer/tournaments/new?org=${approvedOrgs[0].id}`}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
                >
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  <span>Buat Turnamen Sekarang</span>
                </Link>
              </div>
            )}

            {organizerProfiles.length > 0 && !hasApprovedEo && pendingOrgs.length > 0 && (
              <div className="p-4 sm:p-5 rounded-xl border border-[#D8A93A]/45 bg-[#1D1910] text-[#F7F6F2] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#D8A93A] block">
                      Menunggu Persetujuan Admin ESPORT SUMBAR
                    </span>
                    <p className="text-xs text-[#E5E7EB] mt-0.5 leading-relaxed">
                      Profil EO Anda sedang dalam antrean tinjauan Admin. Jika Admin baru saja
                      menyetujui pengajuan Anda, klik tombol di sebelah kanan untuk membuka tombol
                      Buat Turnamen secara instan.
                    </p>
                  </div>
                </div>
                <WorkspaceFreshSync
                  profileId={pendingOrgs[0].id}
                  expectedApprovalStatus={pendingOrgs[0].approvalStatus}
                  showManualButton={true}
                  buttonLabel="Periksa Status Persetujuan"
                />
              </div>
            )}

            {/* PANDUAN CEPAT 3 LANGKAH EO (Open Hairline Strip) */}
            <div className="border-t border-white/12 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#D8A93A]">
                  Panduan Cepat 3 Langkah Event Organizer
                </span>
                <Link
                  href="/rating-rules"
                  className="text-xs font-mono text-[#A8ABB6] hover:text-[#F7F6F2] transition-colors"
                >
                  Pelajari Aturan Rating ESBR
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/12 border-y border-white/12 bg-[#13151C]/50">
                {EO_QUICK_GUIDE_STEPS.map((step) => (
                  <div key={step.num} className="p-4 sm:p-5 flex flex-col gap-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-extrabold text-[#D91147]">
                        {step.num}
                      </span>
                      <h2 className="font-heading text-lg font-black uppercase text-[#F7F6F2] tracking-tight">
                        {step.title}
                      </h2>
                    </div>
                    <p className="text-xs text-[#A8ABB6] leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {organizerProfiles.length === 0 ? (
              <div className="border-y border-white/12 py-12 flex flex-col items-start gap-4">
                <Trophy className="w-10 h-10 text-[#D8A93A]" aria-hidden="true" />
                <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2]">
                  Anda Belum Memiliki Profil Event Organizer
                </h2>
                <p className="text-xs sm:text-sm text-[#A8ABB6] max-w-xl leading-relaxed">
                  Dengan arsitektur Co-Manager ESPORT SUMBAR, akun Anda tetap mempertahankan profil
                  Atlet/Pelatih pribadi sekaligus dapat mendaftarkan profil Event Organizer (EO)
                  untuk menyelenggarakan turnamen resmi.
                </p>
                <Link
                  href="/onboarding?mode=org&type=organizer"
                  className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Daftarkan Profil Event Organizer Sekarang</span>
                </Link>
              </div>
            ) : (
              <div className="border-t border-white/12 pt-6">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#A8ABB6] block mb-4">
                  Profil Event Organizer Anda ({organizerProfiles.length})
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/12 border-y border-white/12 bg-[#13151C]/70">
                  {organizerProfiles.map((org) => {
                    const isPending = org.approvalStatus === "pending_approval";
                    const isRejected = org.approvalStatus === "rejected";
                    const isApproved = org.approvalStatus === "approved";
                    const isGoldVerified = org.verificationStatus === "verified";

                    return (
                      <div key={org.id} className="p-5 flex flex-col justify-between gap-4">
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-[#D8A93A]">
                              {org.esportId}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {isPending && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-mono font-bold uppercase">
                                  <Clock className="w-3 h-3" aria-hidden="true" />
                                  Menunggu Persetujuan Admin
                                </span>
                              )}
                              {isRejected && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[10px] font-mono font-bold uppercase">
                                  <AlertCircle className="w-3 h-3" aria-hidden="true" />
                                  Perlu Perbaikan
                                </span>
                              )}
                              {isApproved && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#2BB673]/15 text-[#34D399] text-[10px] font-mono font-bold uppercase">
                                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                  Disetujui / Aktif
                                </span>
                              )}
                              {isGoldVerified && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#D8A93A]/20 border border-[#D8A93A]/40 text-[#F7D774] text-[10px] font-mono font-bold uppercase">
                                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                  Terverifikasi Emas
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="font-heading text-xl font-black uppercase text-[#F7F6F2]">
                            {org.displayName}
                          </h3>

                          {isPending && (
                            <p className="text-[11px] text-amber-200/90 leading-relaxed">
                              Admin ESPORT SUMBAR sedang meninjau kelayakan profil EO Anda. Tombol
                              Buat Turnamen otomatis terbuka begitu status berubah menjadi Disetujui.
                            </p>
                          )}

                          {isRejected && (
                            <p className="text-[11px] text-rose-200/90 leading-relaxed">
                              {org.approvalNotes ||
                                "Pengajuan profil EO membutuhkan penyesuaian data sebelum dapat menerbitkan turnamen."}
                            </p>
                          )}

                          {isApproved && !isGoldVerified && (
                            <p className="text-[11px] text-[#A8ABB6] leading-relaxed">
                              Sudah disetujui Admin! Dapat langsung membuat Turnamen Open dan
                              mengajukan Turnamen Ber-Rating (Tier 1 sampai 4) untuk pengesahan Admin.{" "}
                              <Link
                                href={`/me/verification?profile=${org.id}`}
                                className="text-[#D8A93A] font-bold hover:underline"
                              >
                                Ajukan Verifikasi Emas EO
                              </Link>{" "}
                              untuk aktivasi rating otomatis Tier 3 dan 4.
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {isApproved ? (
                            <Link
                              href={`/me/organizer/tournaments/new?org=${org.id}`}
                              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center transition-colors"
                            >
                              + Buat Turnamen
                            </Link>
                          ) : (
                            <button
                              type="button"
                              disabled
                              title="Menunggu persetujuan Admin ESPORT SUMBAR"
                              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-white/8 border border-white/12 text-[#8B8F9C] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                            >
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Buat Turnamen Terkunci</span>
                            </button>
                          )}
                          <Link
                            href={`/organizer/${org.slug}`}
                            className="min-h-[40px] px-3 py-2 rounded-lg border border-white/18 hover:bg-white/10 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1 transition-colors"
                          >
                            <span>Profil EO</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE HOSTED TOURNAMENTS LEDGER          */}
        {/* =============================================================== */}
        {organizerProfiles.length > 0 && (
          <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#111216]/16">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Daftar Kompetisi Aktif &amp; Arsip
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1">
                    Turnamen yang Anda Kelola ({myTournaments.length})
                  </h2>
                </div>
                <Link
                  href="/tournaments"
                  className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1"
                >
                  <span>Lihat Kalender Publik</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {myTournaments.length === 0 ? (
                <div className="py-12 border-b border-[#111216]/14 text-sm text-[#4E5260]">
                  {hasApprovedEo ? (
                    <>
                      Belum ada turnamen dibuat. Klik{" "}
                      <strong className="text-[#111216]">Buat Turnamen Baru</strong> di atas untuk
                      membuka formulir klasifikasi turnamen lengkap.
                    </>
                  ) : (
                    <>
                      Turnamen dapat dibuat segera setelah profil Event Organizer Anda disetujui
                      oleh Admin ESPORT SUMBAR.
                    </>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                  {myTournaments.map((t) => (
                    <div
                      key={t.id}
                      className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#EAE6DC]/60 transition-colors px-2 -mx-2"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono mb-1.5">
                          <span className="px-2 py-0.5 rounded-sm bg-[#111216] text-[#FAF9F5] font-bold">
                            {t.gameShort}
                          </span>
                          <span className="px-2 py-0.5 rounded-sm border border-[#111216]/20 text-[#111216] uppercase font-bold">
                            {t.status}
                          </span>
                          {t.isRated ? (
                            <span className="px-2 py-0.5 rounded-sm bg-[#116B42] text-white font-bold">
                              RATED ESBR OTOMATIS
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-sm bg-[#111216]/10 text-[#4E5260] font-bold">
                              {t.ratingApprovalStatus === "pending_admin"
                                ? "MENUNGGU RATING ADMIN"
                                : "OPEN / NON-RATED"}
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216]">
                          {t.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#4E5260] mt-1.5 font-mono">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#8A6208]" aria-hidden="true" />
                            {new Date(t.startAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              timeZone: "Asia/Jakarta",
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                            {t.registeredCount}/{t.maxParticipants} Peserta
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <Link
                          href={`/me/organizer/tournaments/${t.id}`}
                          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kelola Peserta &amp; Input Skor</span>
                        </Link>
                        <Link
                          href={`/tournaments/${t.slug}`}
                          className="min-h-[44px] px-4 py-2 rounded-lg border border-[#111216]/28 hover:bg-[#111216] hover:text-[#FAF9F5] text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>Halaman Publik</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
