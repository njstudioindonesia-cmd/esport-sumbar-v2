import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getProfileByAccountId } from "@/lib/services/core/profile";

export const instant = false;

/**
 * Smart redirector untuk navigasi "Profil Saya".
 * Mengarahkan pengguna langsung ke studio edit profil miliknya,
 * atau ke wizard pendaftaran jika belum memiliki profil.
 */
export default async function MyProfileRedirectPage() {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/profile");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length > 0) {
    redirect("/me/edit");
  }

  const profile = await getProfileByAccountId(authData.user.id);
  if (profile) {
    redirect("/me/edit");
  }

  redirect("/onboarding");
}
