import { describe, it, expect } from "vitest";
import {
  getApplicableRulesForEntity,
  normalizeProfileSnippet,
  type RelationRuleItem,
} from "@/lib/services/relations";
import { mapProfileToUnifiedCardData } from "@/lib/cards/mapping";

describe("V14 Live Games Card Abbreviation & Ecosystem Multi-Division Parity", () => {
  it("preserves live public.games short_name (e.g. TF for Total Football Mobile) on UnifiedCardData", () => {
    const card = mapProfileToUnifiedCardData({
      id: "prof-tf-1",
      entityType: "player",
      displayName: "Bima Pratama",
      ign: "BimaTF",
      esportId: "ESB-PDG-PL-100099",
      slug: "bimatf",
      regionName: "Kota Padang",
      regionCode: "PDG",
      mainGameId: "game-total-football-mobile",
      mainGameName: "Total Football Mobile",
      mainGameShort: "TF",
      roleName: "Striker",
      verificationStatus: "unverified",
      rarityTier: "rookie",
      attributes: {
        game_id: "game-total-football-mobile",
      },
    } as any);

    expect(card.game).toBe("Total Football Mobile");
    expect(card.gameShort).toBe("TF");
  });

  it("exposes multi-division team & organizer relation options and preserves target game/region metadata", () => {
    const baseRules: RelationRuleItem[] = [
      {
        id: "rule-pt",
        sourceEntityType: "player",
        targetEntityType: "team",
        relationType: "anggota",
        requiresApproval: true,
        maxActiveLimit: 3,
        targetMaxActiveLimit: 7,
        gameMatchRequired: false,
        isActive: true,
      },
      {
        id: "rule-pc",
        sourceEntityType: "player",
        targetEntityType: "community",
        relationType: "anggota",
        requiresApproval: true,
        maxActiveLimit: 5,
        targetMaxActiveLimit: null,
        gameMatchRequired: false,
        isActive: true,
      },
    ];

    const playerOptions = getApplicableRulesForEntity(baseRules, "player");
    const teamJoin = playerOptions.find(
      (o) => o.counterpartyEntityType === "team" && o.relationType === "anggota"
    );
    expect(teamJoin).toBeDefined();
    // V15 restored strict same-game roster rule for player <-> team (unlimited multi-division clubs handle other games)
    expect(teamJoin?.gameMatchRequired).toBe(true);
    expect(playerOptions.some((o) => o.counterpartyEntityType === "community")).toBe(true);

    const organizerOptions = getApplicableRulesForEntity(baseRules, "organizer");
    expect(organizerOptions.some((o) => o.counterpartyEntityType === "venue")).toBe(true);
    expect(organizerOptions.some((o) => o.counterpartyEntityType === "team")).toBe(true);

    const snippet = normalizeProfileSnippet({
      id: "team-msq",
      display_name: "MSQ Team",
      entity_type: "team",
      esport_id: "ESB-PDG-TM-100004",
      slug: "msq-team-8781",
      main_game_id: "game-val",
      main_game_name: "Valorant",
      main_game_short: "VAL",
      region_id: "reg-pdg",
      region_name: "Kota Padang",
      sameGame: false,
      rarity_tier: "rookie",
      verification_status: "unverified",
    });

    expect(snippet?.displayName).toBe("MSQ Team");
    expect(snippet?.mainGameName).toBe("Valorant");
    expect(snippet?.mainGameShort).toBe("VAL");
    expect(snippet?.regionName).toBe("Kota Padang");
    expect(snippet?.sameGame).toBe(false);
  });
});
