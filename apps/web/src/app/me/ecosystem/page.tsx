import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { EcosystemHubClient } from "@/components/ecosystem/EcosystemHubClient";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getUserEcosystem } from "@/lib/services/relations";

export const metadata: Metadata = {
  title: "Pusat Ekosistem Terpadu | ESPORT SUMBAR",
  description:
    "Kelola permintaan gabung roster, undangan tim, afiliasi komunitas, kemitraan venue, dan hak pengurus organisasi di ESPORT SUMBAR.",
};

export default async function MyEcosystemPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirectTo=/me/ecosystem");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  const activeProfile =
    (sp.profile ? managed.find((p) => p.id === sp.profile) : null) ||
    managed[0] ||
    null;

  const isVerified = activeProfile?.verificationStatus === "verified";
  let hasRelations = false;
  if (activeProfile) {
    const eco = await getUserEcosystem(activeProfile.id).catch(() => null);
    hasRelations = Boolean(eco && eco.active.length > 0);
  }

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={managed.length > 0}
        isVerified={isVerified}
        hasRelations={hasRelations}
        activeProfileId={activeProfile?.id}
        tone="dark"
      />
      <main className="flex-1 pb-24 lg:pb-14">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center text-sm text-[#A8ABB6]">
              Memuat Pusat Ekosistem 8 Entitas...
            </div>
          }
        >
          <EcosystemHubClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
