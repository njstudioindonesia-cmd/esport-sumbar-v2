import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { getActiveAdsByPlacement } from "@/lib/services/ads";
import { getLiveRatingLeaderboard } from "@/lib/services/ratings";
import { LeaderboardClient } from "@/components/rating/LeaderboardClient";

export const metadata: Metadata = {
  title: "Peringkat & Rating OVR ESBR",
  description:
    "Papan peringkat resmi Atlet, Tim, Pelatih, dan Event Organizer Sumatera Barat berbasis sistem rating ESBR V1 yang saling terhubung.",
};

export default async function LeaderboardPage() {
  const [players, teams, coaches, organizers, premiumAds] = await Promise.all([
    getLiveRatingLeaderboard({ entityType: "player", limit: 50 }),
    getLiveRatingLeaderboard({ entityType: "team", limit: 50 }),
    getLiveRatingLeaderboard({ entityType: "coach", limit: 50 }),
    getLiveRatingLeaderboard({ entityType: "organizer", limit: 50 }),
    getActiveAdsByPlacement(["leaderboard_premium_top"]),
  ]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />
      <main className="flex-1 w-full pb-16 lg:pb-0">
        {premiumAds.length > 0 && (
          <div className="w-full bg-[#0B0C10] border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
              <AdBannerSlot
                ads={premiumAds}
                tier="premium"
                placementSlot="leaderboard_premium_top"
                tone="dark"
              />
            </div>
          </div>
        )}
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
