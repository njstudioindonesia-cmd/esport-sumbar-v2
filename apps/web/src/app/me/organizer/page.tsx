import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle, Trophy, ShieldCheck, Calendar, Users, Settings, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { listPublicTournaments, type TournamentSummary } from "@/lib/services/tournaments";
import { getUserEcosystem } from "@/lib/services/relations";

export default async function OrganizerHubPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  if (!auth?.user) {
    redirect("/login?next=/me/organizer");
  }

  const managed = await getManagedProfilesForAccount(auth.user.id);
  const organizerProfiles = managed.filter((p) => p.entityType === "organizer");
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
        {/* BAND 1: ARENA OBSIDIAN MASTHEAD & EO PROFILES LEDGER            */}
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
                  input skor pertandingan terhubung ke Rating ESBR.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/onboarding?mode=org&type=organizer"
                  className="min-h-[46px] px-4 py-2 rounded-lg border border-white/24 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <PlusCircle className="w-4 h-4 text-[#D8A93A]" />
                  <span>Daftar Profil EO Baru</span>
                </Link>
                {organizerProfiles.length > 0 && (
                  <Link
                    href="/me/organizer/tournaments/new"
                    className="min-h-[46px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Buat Turnamen Baru</span>
                  </Link>
                )}
              </div>
            </div>

            {organizerProfiles.length === 0 ? (
              <div className="border-y border-white/12 py-12 flex flex-col items-start gap-4">
                <Trophy className="w-10 h-10 text-[#D8A93A]" />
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
                  <PlusCircle className="w-4 h-4" />
                  <span>Daftarkan Profil Event Organizer Sekarang</span>
                </Link>
              </div>
            ) : (
              <div className="border-t border-white/12 pt-6">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#A8ABB6] block mb-4">
                  Profil Event Organizer Anda ({organizerProfiles.length})
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/12 border-y border-white/12 bg-[#13151C]/70">
                  {organizerProfiles.map((org) => (
                    <div
                      key={org.id}
                      className="p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-[#D8A93A]">{org.esportId}</span>
                          {org.verificationStatus === "verified" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#2BB673]/15 text-[#34D399] text-[10px] font-mono font-bold uppercase">
                              <ShieldCheck className="w-3 h-3" /> Verified EO
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-sm bg-white/10 text-[#A8ABB6] text-[10px] font-mono uppercase">
                              Open EO
                            </span>
                          )}
                        </div>
                        <h2 className="font-heading text-xl font-black uppercase text-[#F7F6F2] mt-1.5">
                          {org.displayName}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/me/organizer/tournaments/new?org=${org.id}`}
                          className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center"
                        >
                          + Buat Turnamen
                        </Link>
                        <Link
                          href={`/organizer/${org.slug}`}
                          className="min-h-[40px] px-3 py-2 rounded-lg border border-white/18 hover:bg-white/10 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1"
                        >
                          <span>Profil EO</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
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
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {myTournaments.length === 0 ? (
                <div className="py-12 border-b border-[#111216]/14 text-sm text-[#4E5260]">
                  Belum ada turnamen dibuat. Klik{" "}
                  <strong className="text-[#111216]">Buat Turnamen Baru</strong> di atas untuk
                  membuka formulir klasifikasi turnamen lengkap.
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
                          {t.isRated && (
                            <span className="px-2 py-0.5 rounded-sm bg-[#116B42] text-white font-bold">
                              RATED ESBR
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216]">
                          {t.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#4E5260] mt-1.5 font-mono">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#8A6208]" />
                            {new Date(t.startAt).toLocaleDateString("id-ID")}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#B80D3B]" />
                            {t.registeredCount}/{t.maxParticipants} Peserta
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <Link
                          href={`/me/organizer/tournaments/${t.id}`}
                          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Kelola Peserta &amp; Input Skor</span>
                        </Link>
                        <Link
                          href={`/tournaments/${t.slug}`}
                          className="min-h-[44px] px-4 py-2 rounded-lg border border-[#111216]/28 hover:bg-[#111216] hover:text-[#FAF9F5] text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>Halaman Publik</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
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
