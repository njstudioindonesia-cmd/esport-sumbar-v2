import { createAdminClient } from "@/lib/supabase/server";
import { ESBR_CONSTANTS, isValidSpecialCardType } from "@esport-sumbar/domain";
import {
  createEmptySocialSnapshot,
  type ProfileSocialSnapshot,
  type SocialPersonItem,
} from "@/types/social";

export { createEmptySocialSnapshot };
export type { ProfileSocialSnapshot, SocialPersonItem };

function isMissingTableError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

/**
 * Fetches live player connections (following + followers) and public profile likes
 * with batched profile hydration (zero N+1 queries) and strict fault isolation.
 */
export async function getProfileSocialSnapshot(
  targetProfileId: string,
  viewerAccountId?: string | null
): Promise<ProfileSocialSnapshot> {
  if (!targetProfileId) {
    return createEmptySocialSnapshot("");
  }

  try {
    const admin = createAdminClient() as any;

    const [
      followersRes,
      followingRes,
      likersRes,
      followersCountRes,
      followingCountRes,
      likesCountRes,
      viewerLikeRes,
      viewerConnRes,
      targetProfileRes,
    ] = await Promise.all([
      admin
        .from("player_connections")
        .select("follower_account_id, follower_profile_id, created_at")
        .eq("target_profile_id", targetProfileId)
        .order("created_at", { ascending: false })
        .limit(60),
      admin
        .from("player_connections")
        .select("follower_account_id, target_profile_id, created_at")
        .eq("follower_profile_id", targetProfileId)
        .order("created_at", { ascending: false })
        .limit(60),
      admin
        .from("profile_likes")
        .select("liker_account_id, liker_profile_id, created_at")
        .eq("profile_id", targetProfileId)
        .order("created_at", { ascending: false })
        .limit(60),
      admin
        .from("player_connections")
        .select("follower_account_id", { count: "exact", head: true })
        .eq("target_profile_id", targetProfileId),
      admin
        .from("player_connections")
        .select("target_profile_id", { count: "exact", head: true })
        .eq("follower_profile_id", targetProfileId),
      admin
        .from("profile_likes")
        .select("liker_account_id", { count: "exact", head: true })
        .eq("profile_id", targetProfileId),
      viewerAccountId
        ? admin
            .from("profile_likes")
            .select("profile_id")
            .eq("profile_id", targetProfileId)
            .eq("liker_account_id", viewerAccountId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      viewerAccountId
        ? admin
            .from("player_connections")
            .select("target_profile_id")
            .eq("follower_account_id", viewerAccountId)
            .eq("target_profile_id", targetProfileId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      admin
        .from("profiles")
        .select("account_id")
        .eq("id", targetProfileId)
        .maybeSingle(),
    ]);

    if (isMissingTableError(followersRes.error) || isMissingTableError(likersRes.error)) {
      return createEmptySocialSnapshot(targetProfileId, true);
    }

    const followerRows: any[] = followersRes.data || [];
    const followingRows: any[] = followingRes.data || [];
    const likerRows: any[] = likersRes.data || [];

    // Check if target also connected back to viewer (mutual badge)
    let targetConnectedToViewer = false;
    if (viewerAccountId && targetProfileRes.data?.account_id && viewerConnRes.data) {
      const { data: viewerProfiles } = await admin
        .from("profiles")
        .select("id")
        .eq("account_id", viewerAccountId)
        .limit(5);
      const viewerProfIds = (viewerProfiles || []).map((p: any) => p.id);
      if (viewerProfIds.length > 0) {
        const { data: backConn } = await admin
          .from("player_connections")
          .select("target_profile_id")
          .eq("follower_account_id", targetProfileRes.data.account_id)
          .in("target_profile_id", viewerProfIds)
          .limit(1)
          .maybeSingle();
        targetConnectedToViewer = Boolean(backConn);
      }
    }

    // Batch-collect all profile IDs & account IDs to hydrate in ONE query
    const profileIdsToLoad = new Set<string>();
    const likerAccountsWithoutProfile = new Set<string>();

    for (const r of followerRows) {
      if (r.follower_profile_id) profileIdsToLoad.add(r.follower_profile_id);
    }
    for (const r of followingRows) {
      if (r.target_profile_id) profileIdsToLoad.add(r.target_profile_id);
    }
    for (const r of likerRows) {
      if (r.liker_profile_id) profileIdsToLoad.add(r.liker_profile_id);
      else if (r.liker_account_id) likerAccountsWithoutProfile.add(r.liker_account_id);
    }

    const profileMap = new Map<string, any>();
    const profileByAccountMap = new Map<string, any>();
    const ratingMap = new Map<string, { ovr: number; matchesPlayed: number }>();
    const accountFallbackMap = new Map<string, { email: string }>();

    const allProfileIds = Array.from(profileIdsToLoad);
    const missingAccIds = Array.from(likerAccountsWithoutProfile);

    const loadPublicProfilesBatch = async (
      col: "id" | "account_id",
      ids: string[]
    ): Promise<{ data: any[] }> => {
      if (ids.length === 0) return { data: [] };
      const withSpecial = await admin
        .from("public_profiles")
        .select(
          "id, account_id, slug, entity_type, display_name, ign, avatar_url, region_name, main_game_short, verification_status, special_card_type, special_card_label"
        )
        .in(col, ids);
      if (!withSpecial.error) return withSpecial;
      if (withSpecial.error.code === "42703") {
        const legacy = await admin
          .from("public_profiles")
          .select(
            "id, account_id, slug, entity_type, display_name, ign, avatar_url, region_name, main_game_short, verification_status"
          )
          .in(col, ids);
        return { data: legacy.data || [] };
      }
      return { data: [] };
    };

    const [profsRes, extraProfsRes, ratingsRes, accsRes] = await Promise.all([
      loadPublicProfilesBatch("id", allProfileIds),
      loadPublicProfilesBatch("account_id", missingAccIds),
      allProfileIds.length > 0
        ? admin
            .from("profile_ratings")
            .select("profile_id, ovr, matches_played")
            .in("profile_id", allProfileIds)
        : Promise.resolve({ data: [] }),
      missingAccIds.length > 0
        ? admin.from("accounts").select("id, email").in("id", missingAccIds)
        : Promise.resolve({ data: [] }),
    ]);

    for (const p of profsRes.data || []) {
      profileMap.set(p.id, p);
      if (p.account_id && !profileByAccountMap.has(p.account_id)) {
        profileByAccountMap.set(p.account_id, p);
      }
    }
    for (const p of extraProfsRes.data || []) {
      profileMap.set(p.id, p);
      if (p.account_id && !profileByAccountMap.has(p.account_id)) {
        profileByAccountMap.set(p.account_id, p);
      }
    }
    for (const rt of ratingsRes.data || []) {
      ratingMap.set(rt.profile_id, {
        ovr: Number(rt.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
        matchesPlayed: Number(rt.matches_played) || 0,
      });
    }
    for (const a of accsRes.data || []) {
      accountFallbackMap.set(a.id, { email: a.email || "" });
    }

    const followingProfileSet = new Set(followingRows.map((r) => r.target_profile_id));
    const followerProfileSet = new Set(followerRows.map((r) => r.follower_profile_id));

    const mapProfileItem = (
      p: any,
      accountId: string,
      createdAt: string,
      isMutual?: boolean
    ): SocialPersonItem => {
      if (!p) {
        const fallbackEmail = accountFallbackMap.get(accountId)?.email || "";
        const safeName = fallbackEmail ? fallbackEmail.split("@")[0] : "Anggota Sumbar";
        return {
          accountId,
          profileId: null,
          slug: null,
          entityType: "user",
          displayName: safeName,
          ign: null,
          avatarUrl: null,
          regionName: "Sumatera Barat",
          gameShort: "ESP",
          verificationStatus: "unverified",
          ovr: ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          createdAt,
          isMutual,
        };
      }

      const rt = ratingMap.get(p.id);
      const ovr =
        p.entity_type === "player" && (!rt || rt.matchesPlayed === 0)
          ? ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR
          : rt?.ovr || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;

      return {
        accountId: p.account_id || accountId,
        profileId: p.id,
        slug: p.slug || null,
        entityType: p.entity_type || "player",
        displayName: p.display_name || "Pemain",
        ign: p.ign || null,
        avatarUrl: p.avatar_url || null,
        regionName: p.region_name || "Sumatera Barat",
        gameShort: p.main_game_short || "ESP",
        verificationStatus: p.verification_status || "unverified",
        specialCardType: isValidSpecialCardType(p.special_card_type)
          ? p.special_card_type
          : null,
        specialCardLabel: p.special_card_label ? String(p.special_card_label) : null,
        ovr,
        createdAt,
        isMutual,
      };
    };

    const followers: SocialPersonItem[] = followerRows
      .map((r) => {
        const p = profileMap.get(r.follower_profile_id);
        if (!p) return null;
        return mapProfileItem(
          p,
          r.follower_account_id,
          r.created_at,
          followingProfileSet.has(r.follower_profile_id)
        );
      })
      .filter((x): x is SocialPersonItem => x !== null);

    const following: SocialPersonItem[] = followingRows
      .map((r) => {
        const p = profileMap.get(r.target_profile_id);
        if (!p) return null;
        return mapProfileItem(
          p,
          p.account_id || "",
          r.created_at,
          followerProfileSet.has(r.target_profile_id)
        );
      })
      .filter((x): x is SocialPersonItem => x !== null);

    const likers: SocialPersonItem[] = likerRows.map((r) => {
      const p =
        (r.liker_profile_id ? profileMap.get(r.liker_profile_id) : null) ||
        profileByAccountMap.get(r.liker_account_id) ||
        null;
      return mapProfileItem(p, r.liker_account_id, r.created_at);
    });

    return {
      profileId: targetProfileId,
      likesCount: likesCountRes.count ?? likers.length,
      followersCount: followersCountRes.count ?? followers.length,
      followingCount: followingCountRes.count ?? following.length,
      viewerHasLiked: Boolean(viewerLikeRes.data),
      viewerIsConnected: Boolean(viewerConnRes.data),
      isMutual: Boolean(viewerConnRes.data && targetConnectedToViewer),
      followers,
      following,
      likers,
      migrationRequired: false,
    };
  } catch (err) {
    console.warn("[Social] getProfileSocialSnapshot graceful fallback:", err);
    return createEmptySocialSnapshot(targetProfileId, false);
  }
}
