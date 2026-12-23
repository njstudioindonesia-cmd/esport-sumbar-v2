import { describe, it, expect } from "vitest";
import {
  ORDERED_SPECIAL_CARDS,
  SPECIAL_CARD_REGISTRY,
  SPECIAL_CARD_TYPES,
  formatIsoToJakartaInput,
  getSpecialCardMeta,
  isValidSpecialCardType,
  parseJakartaDateTimeToIso,
  sanitizeSpecialCardLabel,
} from "@esport-sumbar/domain";
import {
  mapProfileToCardVariantItem,
  mapProfileToUnifiedCardData,
} from "@/lib/cards/mapping";

describe("V10 Rating Purity — Player OVR Never Rises From Team Join or Rarity Tier", () => {
  it("keeps a 0-match player at pure baseline OVR 58 & rookie even if rarityTier was bumped to contender/elite/legend", () => {
    const qanzJoinedTeam = {
      id: "e41ec546-1845-4651-96b6-7e8c74e9e2b7",
      slug: "qanz",
      esportId: "ESB-PDG-PL-100012",
      entityType: "player",
      displayName: "QanZ",
      ign: "QanZ",
      regionName: "Kota Padang",
      regionCode: "PDG",
      mainGameName: "Mobile Legends: Bang Bang",
      verificationStatus: "verified",
      rarityTier: "contender", // Stale rarity from joining a team
      relations: [
        {
          roleInRelation: "anggota",
          targetProfile: {
            entityType: "team",
            displayName: "MSQ Team",
            slug: "msq-team",
          },
        },
      ],
      rating: undefined,
    };

    const card = mapProfileToCardVariantItem(qanzJoinedTeam);
    expect(card.data.rating?.ovr).toBe(58);
    expect(card.data.rating?.isProvisional).toBe(true);
    expect(card.rarity).toBe("rookie");
    expect(card.data.team?.name).toBe("MSQ Team");
  });

  it("keeps a 0-match player with explicit empty rating row at OVR 58", () => {
    const card = mapProfileToCardVariantItem({
      id: "p-zero",
      slug: "zero-match",
      entityType: "player",
      displayName: "Zero Match",
      rarityTier: "legend",
      verificationStatus: "verified",
      rating: {
        ovr: 71,
        esbrPoints: 1350,
        matchesPlayed: 0,
        isProvisional: true,
      },
    });

    expect(card.data.rating?.ovr).toBe(58);
    expect(card.rarity).toBe("rookie");
  });

  it("uses real match-earned OVR when player has matchesPlayed > 0", () => {
    const card = mapProfileToCardVariantItem({
      id: "p-played",
      slug: "pro-player",
      entityType: "player",
      displayName: "Pro Athlete",
      rarityTier: "rookie",
      verificationStatus: "verified",
      rating: {
        ovr: 76,
        esbrPoints: 1520,
        matchesPlayed: 6,
        wins: 5,
        losses: 1,
        isProvisional: false,
      },
    });

    expect(card.data.rating?.ovr).toBe(76);
    expect(card.data.rating?.matchesPlayed).toBe(6);
    expect(card.rarity).toBe("contender");
  });
});

describe("V10 Exclusive 5-Kasta Holographic Special Cards", () => {
  it("enforces strict descending Kasta hierarchy: Black Card (#1) > Legends (#2) > Pro (#3) > Official (#4) > Gold Esport Sumbar (#5)", () => {
    expect(SPECIAL_CARD_TYPES).toEqual([
      "black_card",
      "legends",
      "pro",
      "official",
      "gold_esb",
    ]);

    expect(ORDERED_SPECIAL_CARDS.map((c) => [c.kastaRank, c.type, c.name])).toEqual([
      [1, "black_card", "Black Card"],
      [2, "legends", "Legends"],
      [3, "pro", "Pro"],
      [4, "official", "Official"],
      [5, "gold_esb", "Gold Esport Sumbar"],
    ]);

    expect(SPECIAL_CARD_REGISTRY.black_card.kastaRank).toBeLessThan(
      SPECIAL_CARD_REGISTRY.legends.kastaRank
    );
    expect(SPECIAL_CARD_REGISTRY.legends.kastaRank).toBeLessThan(
      SPECIAL_CARD_REGISTRY.pro.kastaRank
    );
    expect(SPECIAL_CARD_REGISTRY.pro.kastaRank).toBeLessThan(
      SPECIAL_CARD_REGISTRY.official.kastaRank
    );
    expect(SPECIAL_CARD_REGISTRY.official.kastaRank).toBeLessThan(
      SPECIAL_CARD_REGISTRY.gold_esb.kastaRank
    );
  });

  it("validates special card types and sanitizes optional prestige labels safely", () => {
    expect(isValidSpecialCardType("black_card")).toBe(true);
    expect(isValidSpecialCardType("gold_esb")).toBe(true);
    expect(isValidSpecialCardType("fake_tier")).toBe(false);
    expect(getSpecialCardMeta("legends")?.name).toBe("Legends");
    expect(getSpecialCardMeta("unknown")).toBeNull();

    expect(sanitizeSpecialCardLabel("  MVP <script> Sumbar 2026  ")).toBe(
      "MVP script Sumbar 2026"
    );
    expect(sanitizeSpecialCardLabel("   ")).toBeNull();
    expect(sanitizeSpecialCardLabel("A".repeat(80))?.length).toBe(48);
  });

  it("maps Admin-granted specialCard cleanly without altering pure match OVR", () => {
    const unified = mapProfileToUnifiedCardData({
      id: "p-black",
      slug: "qanz",
      entityType: "player",
      displayName: "QanZ",
      ign: "QanZ",
      rarityTier: "rookie",
      specialCardType: "black_card",
      specialCardLabel: "MVP SUMBAR 2026",
      rating: undefined,
    });

    expect(unified.specialCard?.type).toBe("black_card");
    expect(unified.specialCard?.label).toBe("MVP SUMBAR 2026");
    // Pure OVR MUST remain 58 even with #1 Black Card!
    expect(unified.rating?.ovr).toBe(58);
  });
});

describe("V10 Jakarta (WIB +07:00) Datetime Normalization for Ads & Events", () => {
  it("converts naive WIB datetime-local strings into exact UTC ISO timestamps (-7h)", () => {
    expect(parseJakartaDateTimeToIso("2026-12-23T13:35")).toBe(
      "2026-12-23T06:35:00.000Z"
    );
    expect(parseJakartaDateTimeToIso("2026-12-23T00:00")).toBe(
      "2026-12-22T17:00:00.000Z"
    );
  });

  it("round-trips UTC ISO strings back to WIB datetime-local input values accurately", () => {
    const iso = parseJakartaDateTimeToIso("2026-12-23T13:35");
    expect(formatIsoToJakartaInput(iso)).toBe("2026-12-23T13:35");
  });

  it("returns null/empty gracefully for blank or invalid timestamps", () => {
    expect(parseJakartaDateTimeToIso("")).toBeNull();
    expect(parseJakartaDateTimeToIso(null)).toBeNull();
    expect(parseJakartaDateTimeToIso("not-a-date")).toBeNull();
    expect(formatIsoToJakartaInput(null)).toBe("");
  });
});
