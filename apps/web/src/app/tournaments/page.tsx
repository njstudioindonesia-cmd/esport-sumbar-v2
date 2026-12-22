import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { TournamentsHubClient } from "@/components/tournaments/TournamentsHubClient";

export const metadata: Metadata = {
  title: "Turnamen & Event Organizer | ESPORT SUMBAR",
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
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-28 lg:pb-16">
        <TournamentsHubClient
          tournaments={tournaments}
          hasOrganizerProfile={hasOrganizerProfile}
        />
      </main>
      <Footer />
    </div>
  );
}
