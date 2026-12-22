import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getLiveRatingLeaderboard } from "@/lib/services/ratings";
import { LeaderboardClient } from "@/components/rating/LeaderboardClient";

export const metadata: Metadata = {
  title: "Peringkat & Rating OVR ESBR | ESPORT SUMBAR",
  description:
    "Papan peringkat resmi Atlet, Tim, Pelatih, dan Event Organizer Sumatera Barat berbasis sistem rating ESBR V1 yang saling terhubung.",
};

export default async function LeaderboardPage() {
  const [players, teams, coaches, organizers] = await Promise.all([
    getLiveRatingLeaderboard({ entityType: "player", limit: 50 }),
    getLiveRatingLeaderboard({ entityType: "team", limit: 50 }),
    getLiveRatingLeaderboard({ entityType: "coach", limit: 50 }),
    getLiveRatingLeaderboard({ entityType: "organizer", limit: 50 }),
  ]);

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-28 lg:pb-16">
        <LeaderboardClient
          players={players}
          teams={teams}
          coaches={coaches}
          organizers={organizers}
        />
      </main>
      <Footer />
    </div>
  );
}
