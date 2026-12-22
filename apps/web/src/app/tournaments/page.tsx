import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { TournamentsHubClient } from "@/components/tournaments/TournamentsHubClient";

export const metadata: Metadata = {
  title: "Turnamen & Event Organizer",
  description:
    "Daftar turnamen esport resmi Sumatera Barat oleh Event Organizer terdaftar, terhubung langsung dengan sistem rating OVR pemain, tim, dan pelatih.",
};

export default async function TournamentsPage() {
  const tournaments = await listPublicTournaments({ limit: 50 });

  let hasOrganizerProfile = false;
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (auth?.user) {
      const managed = await getManagedProfilesForAccount(auth.user.id);
      hasOrganizerProfile = managed.some((p) => p.entityType === "organizer");
    }
  } catch {
    hasOrganizerProfile = false;
  }

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />
      <main className="flex-1 w-full pb-16 lg:pb-0">
        <TournamentsHubClient
          tournaments={tournaments}
          hasOrganizerProfile={hasOrganizerProfile}
        />
      </main>
      <Footer />
    </div>
  );
}
