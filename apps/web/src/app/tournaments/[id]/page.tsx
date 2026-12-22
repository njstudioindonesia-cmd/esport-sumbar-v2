import React from "react";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { getTournamentDetail } from "@/lib/services/tournaments";
import {
  getManagedProfilesForAccount,
  type ManagedProfileSummary,
} from "@/lib/services/managed-profiles";
import { getPublicProfileRelations } from "@/lib/services/relations";
import { TournamentDetailView } from "@/components/tournaments/TournamentDetailView";

export const instant = false;

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  const currentUserId = auth?.user?.id;

  const tournament = await getTournamentDetail(id, currentUserId);
  if (!tournament) {
    notFound();
  }

  let eligibleProfiles: ManagedProfileSummary[] = [];
  const teamRosters: Record<
    string,
    {
      teamProfileId: string;
      players: Array<{ id: string; displayName: string; ign: string | null }>;
      coaches: Array<{ id: string; displayName: string; ign: string | null }>;
    }
  > = {};

  if (currentUserId) {
    const managed = await getManagedProfilesForAccount(currentUserId);
    eligibleProfiles = managed.filter((p) =>
      tournament.entryType === "solo" ? p.entityType === "player" : p.entityType === "team"
    );

    if (tournament.entryType !== "solo") {
      await Promise.all(
        eligibleProfiles.map(async (team) => {
          try {
            const rels = await getPublicProfileRelations(team.id);
            const flat = Object.values(rels).flat();
            teamRosters[team.id] = {
              teamProfileId: team.id,
              players: flat
                .filter(
                  (r) => r.relationType === "anggota" && r.otherProfile.entityType === "player"
                )
                .map((r) => ({
                  id: r.otherProfile.id,
                  displayName: r.otherProfile.displayName,
                  ign: r.otherProfile.ign || null,
                })),
              coaches: flat
                .filter(
                  (r) => r.relationType === "pelatih" && r.otherProfile.entityType === "coach"
                )
                .map((r) => ({
                  id: r.otherProfile.id,
                  displayName: r.otherProfile.displayName,
                  ign: r.otherProfile.ign || null,
                })),
            };
          } catch {
            teamRosters[team.id] = { teamProfileId: team.id, players: [], coaches: [] };
          }
        })
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-16">
        <TournamentDetailView
          tournament={tournament}
          eligibleProfiles={eligibleProfiles}
          teamRosters={teamRosters}
          isAuthenticated={Boolean(currentUserId)}
        />
      </main>
      <Footer />
    </div>
  );
}
