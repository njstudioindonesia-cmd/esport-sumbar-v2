import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle, Trophy, ShieldCheck, Calendar, Users, Settings } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { listPublicTournaments, type TournamentSummary } from "@/lib/services/tournaments";

export default async function OrganizerHubPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  if (!auth?.user) {
    redirect("/login?next=/me/organizer");
  }

  const managed = await getManagedProfilesForAccount(auth.user.id);
  const organizerProfiles = managed.filter((p) => p.entityType === "organizer");

  const hostedLists = await Promise.all(
    organizerProfiles.map((org) =>
      listPublicTournaments({ organizerProfileId: org.id, limit: 30 })
    )
  );
  const myTournaments: TournamentSummary[] = hostedLists.flat();

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-16 flex flex-col gap-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#F7D774]">
              Event Organizer Workspace
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold uppercase text-white mt-1">
              Manajemen Event &amp; Turnamen EO
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-1.5">
              Buat turnamen dengan klasifikasi lengkap, kelola pendaftaran tim/pemain, dan input
              skor pertandingan terhubung ke Rating ESBR.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/onboarding?mode=org&type=organizer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white inline-flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4 text-[#F7D774]" />
              <span>Daftar Profil EO Baru</span>
            </Link>
            {organizerProfiles.length > 0 && (
              <Link
                href="/me/organizer/tournaments/new"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg"
              >
                <Trophy className="w-4 h-4" />
                <span>Buat Turnamen Baru</span>
              </Link>
            )}
          </div>
        </div>

        {organizerProfiles.length === 0 ? (
          <div className="p-12 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 text-center flex flex-col items-center gap-4">
            <Trophy className="w-12 h-12 text-[#F7D774]" />
            <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
              Anda Belum Memiliki Profil Event Organizer
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-lg leading-relaxed">
              Dengan arsitektur Co-Manager ESPORT SUMBAR, akun Anda tetap mempertahankan profil
              Atlet/Pelatih pribadi sekaligus dapat mendaftarkan profil Event Organizer (EO) untuk
              membuat turnamen.
            </p>
            <Link
              href="/onboarding?mode=org&type=organizer"
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Daftarkan Profil Event Organizer Sekarang</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Managed EO Profiles */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {organizerProfiles.map((org) => (
                <div
                  key={org.id}
                  className="p-5 rounded-2xl bg-[#0D1124] border border-white/10 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[#F7D774]">{org.esportId}</span>
                      {org.verificationStatus === "verified" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2BB673]/15 text-[#34D399] text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" /> Verified EO
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#94A3B8] text-[10px]">
                          Open EO
                        </span>
                      )}
                    </div>
                    <h2 className="font-heading text-xl font-extrabold text-white mt-1">
                      {org.displayName}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/me/organizer/tournaments/new?org=${org.id}`}
                      className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold text-center"
                    >
                      + Buat Turnamen
                    </Link>
                    <Link
                      href={`/organizer/${org.slug}`}
                      className="min-h-[38px] px-3 py-2 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-semibold text-white"
                    >
                      Profil EO
                    </Link>
                  </div>
                </div>
              ))}
            </section>

            {/* Hosted Tournaments */}
            <section className="flex flex-col gap-4">
              <h2 className="font-heading text-2xl font-bold uppercase text-white">
                Turnamen yang Anda Kelola ({myTournaments.length})
              </h2>
              {myTournaments.length === 0 ? (
                <div className="p-10 rounded-2xl bg-[#0D1124] border border-white/10 text-center text-xs text-[#94A3B8]">
                  Belum ada turnamen dibuat. Klik <strong>Buat Turnamen Baru</strong> di atas untuk
                  membuka formulir klasifikasi turnamen lengkap.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myTournaments.map((t) => (
                    <div
                      key={t.id}
                      className="p-5 rounded-2xl bg-[#0D1124] border border-white/10 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono mb-2">
                          <span className="px-2 py-0.5 rounded bg-white/10 text-[#F7D774]">
                            {t.gameShort}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/10 text-white uppercase">
                            {t.status}
                          </span>
                          {t.isRated && (
                            <span className="px-2 py-0.5 rounded bg-[#2BB673]/20 text-[#34D399] font-bold">
                              RATED
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading text-xl font-bold text-white">{t.title}</h3>
                        <div className="flex items-center gap-4 text-xs text-[#94A3B8] mt-2">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#F7D774]" />
                            {new Date(t.startAt).toLocaleDateString("id-ID")}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#FF4D79]" />
                            {t.registeredCount}/{t.maxParticipants} Peserta
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                        <Link
                          href={`/me/organizer/tournaments/${t.id}`}
                          className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C454] text-[#090B17] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Kelola Peserta &amp; Input Skor</span>
                        </Link>
                        <Link
                          href={`/tournaments/${t.slug}`}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-semibold text-white inline-flex items-center"
                        >
                          Halaman Publik
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
