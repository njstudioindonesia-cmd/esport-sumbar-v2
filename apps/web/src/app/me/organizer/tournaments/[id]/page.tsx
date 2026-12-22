import React from "react";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { getTournamentDetail } from "@/lib/services/tournaments";
import { OrganizerTournamentManager } from "@/components/tournaments/OrganizerTournamentManager";

export const instant = false;

export default async function ManageOrganizerTournamentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-16">
        <OrganizerTournamentManager tournament={tournament} />
      </main>
      <Footer />
    </div>
  );
}
