import React from "react";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { CreateTournamentForm } from "@/components/tournaments/CreateTournamentForm";

export default async function NewTournamentPage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  if (!auth?.user) {
    redirect("/login?next=/me/organizer/tournaments/new");
  }

  const managed = await getManagedProfilesForAccount(auth.user.id);
  const organizerProfiles = managed.filter((p) => p.entityType === "organizer");

  if (organizerProfiles.length === 0) {
    redirect("/onboarding?mode=org&type=organizer");
  }

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-16">
        <div className="max-w-4xl mx-auto mb-6">
          <span className="text-xs font-mono uppercase tracking-wider text-[#F7D774]">
            Formulir Klasifikasi Turnamen Lengkap
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold uppercase text-white mt-1">
            Buat Turnamen Baru
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Lengkapi klasifikasi tier, format pertandingan, batas kelayakan OVR/verifikasi, hadiah,
            serta pertanyaan kustom pendaftaran.
          </p>
        </div>

        <CreateTournamentForm
          organizerProfiles={organizerProfiles}
          initialOrgId={sp.org}
        />
      </main>
      <Footer />
    </div>
  );
}
