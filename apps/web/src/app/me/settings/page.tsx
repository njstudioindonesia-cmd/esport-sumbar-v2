import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getProfileByAccountId } from "@/lib/services/core/profile";

/**
 * Pengalihan Arsitektur V6: Pengaturan Privasi & Profil
 * Mengalihkan /me/settings langsung ke pengaturan privasi profil aktif.
 */
export default async function MySettingsPage() {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/settings");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length > 0) {
    redirect(`/me/privacy?profile=${managed[0].id}`);
  }

  const profile = await getProfileByAccountId(authData.user.id);
  if (profile) {
    redirect(`/me/privacy?profile=${profile.id}`);
  }

  redirect("/onboarding");
}
