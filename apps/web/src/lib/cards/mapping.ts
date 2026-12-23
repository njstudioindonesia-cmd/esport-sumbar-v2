import { OFFICIAL_GAMES } from "@/data/games";
import {
  ESBR_CONSTANTS,
  isValidSpecialCardType,
  resolveCardRarityFromOvr,
  sanitizeSpecialCardLabel,
  type SpecialCardType,
} from "@esport-sumbar/domain";
import {
  type UnifiedCardData,
  type CardVariantItem,
  type CardEntityType,
  type CardRarity,
  mapVerificationToCard,
} from "@/types/card";

export function resolveGameName(gameIdentifier?: string | null): string {
  if (!gameIdentifier || typeof gameIdentifier !== "string") return "Esport";
  const trimmed = gameIdentifier.trim().toLowerCase();
  const matched = OFFICIAL_GAMES.find(
    (g) =>
      g.id.toLowerCase() === trimmed ||
      g.slug.toLowerCase() === trimmed ||
      g.shortName.toLowerCase() === trimmed ||
      g.name.toLowerCase() === trimmed
  );
  return matched ? matched.name : gameIdentifier;
}

/**
 * Memetakan profil Supabase (termasuk relasi aktif entity_relations & rating ESBR)
 * ke UnifiedCardData untuk EsportCard EA FC Collector, ShareCardModal, Beranda, Jelajah, dan Profil.
 */
export function mapProfileToUnifiedCardData(profile: any): UnifiedCardData {
  if (!profile) {
    return {
      esportId: "ESB-SB-PL-000000",
      displayName: "Atlet Esport",
      region: { name: "Sumatera Barat", code: "SB" },
      game: "Esport",
      rating: { ovr: 58, esbrPoints: 1200, isProvisional: true },
    };
  }

  const attrs = profile.attributes || profile.metadata_jsonb || profile.metadata || {};
  const entityType: CardEntityType = (profile.entityType ||
    profile.entity_type ||
    "player") as CardEntityType;

  // 1. Resolusi Game sesuai entitas (prioritaskan mainGameName dari join live public.games)
  const dbGameName = profile.mainGameName || profile.main_game_name || null;
  let resolvedGame = "Esport";
  if (entityType === "venue") {
    resolvedGame = (attrs.venue_type || "Gaming Arena").toUpperCase();
  } else if (entityType === "organizer") {
    if (dbGameName) {
      resolvedGame = resolveGameName(dbGameName);
    } else if (attrs.focus_game && String(attrs.focus_game).trim().toLowerCase() !== "multi") {
      resolvedGame = resolveGameName(attrs.focus_game);
    } else {
      resolvedGame = "Multi-Game EO";
    }
  } else if (entityType === "team") {
    resolvedGame = resolveGameName(dbGameName || attrs.game_division || attrs.game_id);
  } else if (entityType === "community") {
    const focus =
      attrs.primary_game ||
      (Array.isArray(attrs.game_focus) && attrs.game_focus.length > 0
        ? attrs.game_focus[0]
        : null);
    resolvedGame = resolveGameName(dbGameName || focus || attrs.game_id);
  } else if (entityType === "campus" || entityType === "school") {
    const coached =
      attrs.primary_game ||
      (Array.isArray(attrs.coached_games) && attrs.coached_games.length > 0
        ? attrs.coached_games[0]
        : null);
    resolvedGame = resolveGameName(dbGameName || coached || attrs.game_id);
  } else {
    resolvedGame = resolveGameName(
      dbGameName || attrs.game_division || attrs.primary_game || attrs.game_id
    );
  }

  const resolvedGameShort: string | null =
    entityType === "venue"
      ? null
      : profile.mainGameShort || profile.main_game_short || null;

  // 2. Resolusi Role / Tagline
  let resolvedRole: string = profile.roleName || profile.role_name || attrs.role || "";
  if (!resolvedRole) {
    switch (entityType) {
      case "team":
        resolvedRole = "SQUAD";
        break;
      case "community":
        resolvedRole = "KOMUNITAS";
        break;
      case "venue":
        resolvedRole = attrs.venue_type || "ARENA";
        break;
      case "campus":
        resolvedRole = "KAMPUS";
        break;
      case "school":
        resolvedRole = "SEKOLAH";
        break;
      case "coach":
        resolvedRole = "COACH";
        break;
      case "organizer":
        resolvedRole = "EO";
        break;
      default:
        resolvedRole = "PLAYER";
        break;
    }
  }

  // 3. Ekstrak relasi nyata dari entity_relations
  const rawRelations: Array<{
    roleInRelation: string;
    targetProfile: any;
  }> = Array.isArray(profile.relations) ? profile.relations : [];

  const activeTeamRel = rawRelations.find(
    (r) =>
      r.targetProfile?.entityType === "team" &&
      (r.roleInRelation === "anggota" || r.roleInRelation === "pelatih")
  );

  const activeCommunityRel = rawRelations.find(
    (r) =>
      r.targetProfile?.entityType === "community" &&
      (r.roleInRelation === "anggota" ||
        r.roleInRelation === "naungan" ||
        r.roleInRelation === "penasihat" ||
        r.roleInRelation === "afiliasi")
  );

  const activePlayerRels = rawRelations.filter(
    (r) => r.targetProfile?.entityType === "player" && r.roleInRelation === "anggota"
  );

  const activeCoachRel = rawRelations.find(
    (r) => r.targetProfile?.entityType === "coach" && r.roleInRelation === "pelatih"
  );

  const activeCommunityMemberCount = rawRelations.filter(
    (r) => r.roleInRelation === "anggota" || r.roleInRelation === "naungan"
  ).length;

  const activeCampusCount = rawRelations.filter(
    (r) => r.roleInRelation === "mahasiswa" || r.roleInRelation === "mewakili"
  ).length;

  const activeSchoolCount = rawRelations.filter(
    (r) => r.roleInRelation === "siswa" || r.roleInRelation === "mewakili"
  ).length;

  // 4. Resolusi Manager / Kapten / Pembina
  let captainOrManager: { name: string; role: "Kapten" | "Manajer" } | undefined = undefined;
  if (attrs.manager_name) {
    const mRole =
      attrs.manager_role === "Kapten Tim" || attrs.manager_role === "Kapten"
        ? "Kapten"
        : "Manajer";
    captainOrManager = { name: attrs.manager_name, role: mRole };
  } else if (attrs.leader_name) {
    captainOrManager = { name: attrs.leader_name, role: "Kapten" };
  } else if (attrs.advisor_name) {
    captainOrManager = { name: attrs.advisor_name, role: "Manajer" };
  }

  const homebase =
    attrs.homebase ||
    attrs.coverage_area ||
    profile.regionName ||
    profile.region_name ||
    "Sumatera Barat";

  const activeTeamName =
    activeTeamRel?.targetProfile?.displayName || attrs.team_name || undefined;
  const activeTeamLogoUrl = activeTeamRel?.targetProfile?.avatarUrl || undefined;
  const activeTeamSlug = activeTeamRel?.targetProfile?.slug || undefined;

  const activeCommunityName = activeCommunityRel?.targetProfile?.displayName || undefined;
  const activeCommunityLogoUrl = activeCommunityRel?.targetProfile?.avatarUrl || undefined;
  const activeCommunitySlug = activeCommunityRel?.targetProfile?.slug || undefined;

  const achievementsList = Array.isArray(profile.achievements)
    ? profile.achievements.map((a: any) => ({
        title: a.title,
        year: String(a.year || ""),
        level: a.level || "provinsi",
        placement: a.placement || "Juara",
      }))
    : undefined;

  // 5. Resolusi Rating ESBR murni dari profile_ratings (Aturan Kemurnian Rating V10:
  // OVR tidak pernah dinaikkan hanya karena rarity_tier, gabung tim, komunitas, atau verifikasi)
  const rawRating = profile.rating;
  const baselineOvr = ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR; // 58
  const rawMatchesPlayed = rawRating
    ? Number(rawRating.matchesPlayed ?? rawRating.matches_played) || 0
    : 0;
  const isZeroMatchPlayer = entityType === "player" && rawMatchesPlayed === 0;

  const mappedRating =
    rawRating && !isZeroMatchPlayer
      ? {
          ovr: Number(rawRating.ovr) || baselineOvr,
          esbrPoints:
            Number(rawRating.esbrPoints ?? rawRating.esbr_points) ||
            ESBR_CONSTANTS.INITIAL_POINTS,
          peakOvr:
            Number(rawRating.peakOvr ?? rawRating.peak_ovr) ||
            Number(rawRating.ovr) ||
            baselineOvr,
          matchesPlayed: rawMatchesPlayed,
          wins: Number(rawRating.wins) || 0,
          losses: Number(rawRating.losses) || 0,
          draws: Number(rawRating.draws) || 0,
          mvpCount: Number(rawRating.mvpCount ?? rawRating.mvp_count) || 0,
          podiumCount: Number(rawRating.podiumCount ?? rawRating.podium_count) || 0,
          isProvisional: Boolean(rawRating.isProvisional ?? rawRating.is_provisional),
          subStats: rawRating.subStats || rawRating.sub_stats_jsonb || undefined,
        }
      : {
          ovr: baselineOvr,
          esbrPoints: ESBR_CONSTANTS.INITIAL_POINTS,
          peakOvr: baselineOvr,
          matchesPlayed: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          mvpCount: 0,
          podiumCount: 0,
          isProvisional: true,
          subStats: undefined,
        };

  // 6. Resolusi Kartu Khusus Hologram (Hanya bisa diberikan oleh Admin Platform)
  const rawSpecialType =
    profile.specialCardType ??
    profile.special_card_type ??
    profile.specialCard?.type ??
    null;
  const validSpecialType: SpecialCardType | null = isValidSpecialCardType(rawSpecialType)
    ? rawSpecialType
    : null;
  const specialCard = validSpecialType
    ? {
        type: validSpecialType,
        label: sanitizeSpecialCardLabel(
          profile.specialCardLabel ??
            profile.special_card_label ??
            profile.specialCard?.label ??
            null
        ),
        grantedAt:
          profile.specialCardGrantedAt ??
          profile.special_card_granted_at ??
          profile.specialCard?.grantedAt ??
          null,
      }
    : undefined;

  return {
    slug: profile.slug,
    esportId: profile.esportId || profile.esport_id || "ESB-SB-PL-000000",
    badgeNumber: profile.verifiedBadgeNo || profile.verified_badge_no || undefined,
    region: {
      name:
        profile.regionName ||
        profile.region_name ||
        (typeof profile.region === "object" ? profile.region?.name : profile.region) ||
        "Sumatera Barat",
      code:
        profile.regionCode ||
        profile.region_code ||
        (typeof profile.region === "object" ? profile.region?.code : "SB") ||
        "SB",
    },
    game: resolvedGame,
    gameShort: resolvedGameShort,
    displayName: profile.displayName || profile.display_name || "Nama Entitas",
    teamName: entityType === "team" ? profile.displayName || profile.display_name : undefined,
    teamTag: attrs.team_tag || undefined,
    ign: profile.ign || undefined,
    avatarUrl: profile.avatarUrl || profile.avatar_url || undefined,
    logoUrl:
      entityType === "team" || entityType === "organizer"
        ? profile.avatarUrl || profile.avatar_url || undefined
        : undefined,
    role: resolvedRole,
    team: activeTeamName
      ? { name: activeTeamName, logoUrl: activeTeamLogoUrl, slug: activeTeamSlug }
      : undefined,
    communityAffiliation: activeCommunityName
      ? {
          name: activeCommunityName,
          logoUrl: activeCommunityLogoUrl,
          slug: activeCommunitySlug,
        }
      : undefined,
    rosterCount:
      entityType === "team"
        ? { current: activePlayerRels.length, max: 7 }
        : undefined,
    rosterMembers:
      entityType === "team"
        ? activePlayerRels.slice(0, 5).map((r) => ({
            ign: r.targetProfile?.ign || r.targetProfile?.displayName || "Pemain",
            role: "Roster",
            avatarUrl: r.targetProfile?.avatarUrl || undefined,
          }))
        : undefined,
    coachName:
      entityType === "team"
        ? activeCoachRel?.targetProfile?.ign || activeCoachRel?.targetProfile?.displayName
        : undefined,
    achievements: achievementsList,
    homebase,
    captainOrManager,
    joinedAt:
      profile.createdAt || profile.created_at
        ? new Date(profile.createdAt || profile.created_at).getFullYear().toString()
        : undefined,
    foundedAt: attrs.founded_year ? String(attrs.founded_year) : undefined,

    community: {
      memberCount: activeCommunityMemberCount || attrs.estimated_members,
      activityFrequency: attrs.activity_frequency,
      focusGames: Array.isArray(attrs.game_focus) ? attrs.game_focus : undefined,
    },

    venue: {
      venueType: attrs.venue_type,
      capacityUnits: attrs.capacity_units,
      address: attrs.business_address,
      isTournamentReady: attrs.is_tournament_ready,
      facilities: Array.isArray(attrs.facilities) ? attrs.facilities : undefined,
    },

    campus: {
      campusName: attrs.campus_name,
      clubName: attrs.esport_club_name,
      memberCount: activeCampusCount || attrs.member_count,
      coachedGames: Array.isArray(attrs.coached_games) ? attrs.coached_games : undefined,
    },

    school: {
      schoolName: attrs.school_name,
      educationLevel: attrs.education_level,
      studentCount: activeSchoolCount || attrs.student_count,
      coachedGames: Array.isArray(attrs.coached_games) ? attrs.coached_games : undefined,
    },

    organizer:
      entityType === "organizer"
        ? {
            organizationType: attrs.organization_type || "Event Organizer",
            totalEvents: Number(attrs.total_events_hosted) || 0,
            ratedEvents: Number(attrs.rated_events_hosted) || 0,
            totalParticipants: Number(attrs.total_participants_served) || 0,
          }
        : undefined,

    rating: mappedRating,
    specialCard,
  };
}

export function mapProfileToCardVariantItem(profile: any): CardVariantItem {
  const entityType = (profile.entityType || profile.entity_type || "player") as CardEntityType;
  const rawVerificationStatus = profile.verificationStatus || profile.verification_status;
  const verification = mapVerificationToCard(rawVerificationStatus);
  const data = mapProfileToUnifiedCardData(profile);

  // Sync rarity tier from live rating when available; enforce rookie for 0-match players
  const matchesPlayed = Number(
    profile.rating?.matchesPlayed ?? profile.rating?.matches_played ?? 0
  );
  let rarity = (profile.rarityTier || profile.rarity_tier || "rookie") as CardRarity;
  if (entityType === "player") {
    rarity =
      matchesPlayed > 0 && profile.rating
        ? resolveCardRarityFromOvr(
            profile.rating.ovr,
            rawVerificationStatus,
            matchesPlayed
          )
        : "rookie";
  } else if (profile.rating && matchesPlayed > 0) {
    rarity = resolveCardRarityFromOvr(
      profile.rating.ovr,
      rawVerificationStatus,
      matchesPlayed
    );
  }

  return {
    id: profile.id,
    slug: profile.slug,
    type: entityType,
    rarity,
    verification,
    specialCardType: data.specialCard?.type ?? null,
    data,
  };
}
