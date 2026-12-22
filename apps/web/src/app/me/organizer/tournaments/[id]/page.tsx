import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { WorkspaceFreshSync } from "@/components/journey/WorkspaceFreshSync";
import { createClient } from "@/lib/supabase/server";
import { getTournamentDetail } from "@/lib/services/tournaments";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { OrganizerTournamentManager } from "@/components/tournaments/OrganizerTournamentManager";

export const instant = false;

export default async function ManageOrganizerTournamentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  if (!auth?.user) {
    redirect(`/login?next=/me/organizer/tournaments/${id}`);
  }

  const tournament = await getTournamentDetail(id, auth.user.id);
  if (!tournament) {
    notFound();
  }
  if (!tournament.canManage) {
    redirect(`/tournaments/${tournament.slug}`);
  }

  const managed = await getManagedProfilesForAccount(auth.user.id);
  const isVerified = managed.some((p) => p.verificationStatus === "verified");
  const isOfficiallyRated =
    tournament.isRated && tournament.ratingApprovalStatus === "approved";

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={managed.length > 0}
        isVerified={isVerified}
        hasRelations={true}
        tone="dark"
      />
      <main className="flex-1 w-full bg-[#0B0C10] pb-28 lg:pb-16">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-3 border-b border-white/10 mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/me/organizer"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A8ABB6] hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Workspace EO</span>
          </Link>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
            <span className="text-[#D8A93A]">Panel Kontrol Pertandingan &amp; Podium</span>
            {isOfficiallyRated && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#2BB673]/15 text-[#34D399] font-bold">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                ESBR Aktif
              </span>
            )}
          </div>
        </div>

        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8">
          <WorkspaceFreshSync
            refreshOnFocus={tournament.ratingApprovalStatus === "pending_admin"}
          />
          <OrganizerTournamentManager tournament={tournament} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
