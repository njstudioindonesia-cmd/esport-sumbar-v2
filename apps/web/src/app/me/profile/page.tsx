import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getProfileByAccountId } from "@/lib/services/core/profile";

export const instant = false;

/**
 * Smart redirector untuk navigasi "Profil Saya".
 * Mengarahkan pengguna langsung ke studio edit profil miliknya sambil mempertahankan ?profile=.
 */
export default async function MyProfileRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/profile");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length > 0) {
    const target =
      (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];
    redirect(
      sp.profile
        ? `/me/edit?profile=${encodeURIComponent(target.id)}`
        : "/me/edit"
    );
  }

  const profile = await getProfileByAccountId(authData.user.id);
  if (profile) {
    redirect(
      sp.profile
        ? `/me/edit?profile=${encodeURIComponent(profile.id)}`
        : "/me/edit"
    );
  }

  redirect("/onboarding");
}
