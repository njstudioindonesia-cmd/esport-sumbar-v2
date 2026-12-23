import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { getActiveAdsByPlacement } from "@/lib/services/ads";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { safeAsync } from "@/lib/resilience/safe-async";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { TournamentsHubClient } from "@/components/tournaments/TournamentsHubClient";

export const metadata: Metadata = {
  title: "Turnamen & Event Organizer",
  description:
    "Daftar turnamen esport resmi Sumatera Barat oleh Event Organizer terdaftar, terhubung langsung dengan sistem rating OVR ESBR V2 untuk pemain, tim, dan pelatih.",
  alternates: {
    canonical: "/tournaments",
  },
  openGraph: {
    title: "Turnamen Esport & Event Organizer Sumatera Barat",
    description:
      "Ikuti jadwal turnamen esport resmi Sumatera Barat dan tingkatkan rating ESBR V2 Anda.",
    url: "/tournaments",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Turnamen Esport & Event Organizer Sumatera Barat",
    description:
      "Daftar turnamen esport resmi Sumatera Barat oleh Event Organizer terverifikasi.",
  },
};

async function resolveHasOrganizerProfile(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 10);
    if (!hasAuthCookie) return false;

    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return false;
    const managed = await getManagedProfilesForAccount(auth.user.id);
    return managed.some((p) => p.entityType === "organizer");
  } catch {
    return false;
  }
}

export default async function TournamentsPage() {
  const [tournaments, premiumAds, hasOrganizerProfile] = await Promise.all([
    safeAsync(() => listPublicTournaments({ limit: 50 }), [], "Tournaments.list", 5500),
    safeAsync(
      () => getActiveAdsByPlacement(["tournaments_premium_top"]),
      [],
      "Tournaments.ads",
      4500
    ),
    safeAsync(() => resolveHasOrganizerProfile(), false, "Tournaments.hasEo", 4000),
  ]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />
      <main className="flex-1 w-full pb-16 lg:pb-0">
        <div className="w-full bg-[#0B0C10] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
            <AdBannerSlot
              ads={premiumAds}
              tier="premium"
              placementSlot="tournaments_premium_top"
              tone="dark"
            />
          </div>
        </div>
        <TournamentsHubClient
          tournaments={tournaments}
          hasOrganizerProfile={hasOrganizerProfile}
        />
      </main>
      <Footer />
    </div>
  );
}
