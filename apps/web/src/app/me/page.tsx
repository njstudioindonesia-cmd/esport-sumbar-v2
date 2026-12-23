import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getProfileByAccountId } from "@/lib/services/core/profile";

/**
 * Pengalihan Arsitektur V6: Profil Terpadu Multi-Entitas
 * Mengalihkan /me ke halaman kartu & profil pengguna (/me/card) sambil mempertahankan ?profile=.
 */
export default async function MyOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length > 0) {
    const target =
      (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];
    redirect(
      sp.profile
        ? `/me/card?profile=${encodeURIComponent(target.id)}`
        : "/me/card"
    );
  }

  const profile = await getProfileByAccountId(authData.user.id);
  if (profile) {
    redirect(
      sp.profile
        ? `/me/card?profile=${encodeURIComponent(profile.id)}`
        : "/me/card"
    );
  }

  redirect("/onboarding");
}
