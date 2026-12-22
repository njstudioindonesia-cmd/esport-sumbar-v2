import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getProfileByAccountId } from "@/lib/services/core/profile";

/**
 * Pengalihan Arsitektur V6: Profil Terpadu Multi-Entitas
 * Mengalihkan /me ke halaman kartu & profil pengguna (/me/card) yang mendukung multi-profil
 * dan profil organisasi yang masih menunggu persetujuan admin.
 */
export default async function MyOverviewPage() {
  await connection();
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length > 0) {
    redirect("/me/card");
  }

  const profile = await getProfileByAccountId(authData.user.id);
  if (profile) {
    redirect("/me/card");
  }

  redirect("/onboarding");
}
