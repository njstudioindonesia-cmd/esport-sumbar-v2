import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { createAdminClient, createClient } from "@/lib/supabase/server";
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
  const rawOrganizerProfiles = managed.filter((p) => p.entityType === "organizer");

  if (rawOrganizerProfiles.length === 0) {
    redirect("/onboarding?mode=org&type=organizer");
  }

  const approvalMap = new Map<string, string>();
  try {
    const admin = createAdminClient() as any;
    const { data, error } = await admin
      .from("profiles")
      .select("id, approval_status")
      .in(
        "id",
        rawOrganizerProfiles.map((o) => o.id)
      );
    if (!error && Array.isArray(data)) {
      for (const row of data) {
        approvalMap.set(row.id, row.approval_status || "approved");
      }
    }
  } catch {
    // Graceful fallback before V6 migration runs
  }

  const organizerProfiles = rawOrganizerProfiles.map((org) => ({
    ...org,
    approvalStatus: approvalMap.get(org.id) || "approved",
  }));

  const isVerified = managed.some((p) => p.verificationStatus === "verified");

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={managed.length > 0}
        isVerified={isVerified}
        hasRelations={true}
        tone="dark"
      />
      <main className="flex-1 w-full pb-28 lg:pb-16">
        {/* Arena Obsidian Masthead */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Link
              href="/me/organizer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A8ABB6] hover:text-white mb-4"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Workspace EO</span>
            </Link>
            <span className="block font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
              Formulir Klasifikasi Turnamen Lengkap
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-1">
              Buat Turnamen Baru
            </h1>
            <p className="text-xs sm:text-sm text-[#A8ABB6] mt-1.5 leading-relaxed">
              Lengkapi klasifikasi tier, unggah poster turnamen, tentukan format pertandingan,
              syarat kelayakan OVR/verifikasi, hadiah, serta pertanyaan kustom pendaftaran.
            </p>
          </div>
        </section>

        {/* Graphite Form Stage */}
        <section className="w-full bg-[#13151C] py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <CreateTournamentForm
              organizerProfiles={organizerProfiles}
              initialOrgId={sp.org}
            />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
