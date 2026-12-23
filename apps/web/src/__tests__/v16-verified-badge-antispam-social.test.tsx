import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { EsportCard } from "@/components/card/EsportCard";
import type { UnifiedCardData } from "@/types/card";

const ROOT_DIR = path.resolve(__dirname, "../../../..");

function makeCardData(overrides: Partial<UnifiedCardData> = {}): UnifiedCardData {
  return {
    esportId: "ESB-PDG-PL-100419",
    badgeNumber: "VER-2026-0419",
    slug: "ranggamn",
    displayName: "Rangga Minang",
    ign: "RanggaMN",
    region: { name: "Kota Padang", code: "PDG" },
    game: "Mobile Legends: Bang Bang",
    gameShort: "MLBB",
    role: "EXP Lane",
    rating: {
      ovr: 88,
      esbrPoints: 1620,
      subStats: {
        MEC: 90,
        PRF: 87,
        MAC: 85,
        MNT: 86,
      },
    },
    ...overrides,
  };
}

describe("V16 Master Release: Gold Verified Card Seal, +4% Backdrops, Anti-Spam Verification & Social Studio Pack", () => {
  it("renders unmistakable Gold Verified Seal on Standard Marawa cards (front portrait pill + nameplate seal + back TERVERIFIKASI EMAS)", () => {
    const html = renderToStaticMarkup(
      <EsportCard
        type="player"
        rarity="elite"
        verification="verified"
        data={makeCardData()}
        size="md"
      />
    );

    expect(html).toContain("VERIFIED");
    expect(html).toContain("TERVERIFIKASI EMAS");
    expect(html).toContain("VER-2026-0419");
  });

  it("renders Gold Verified Seal independently on Admin Special Hologram cards (including Black Card back face)", () => {
    const html = renderToStaticMarkup(
      <EsportCard
        type="player"
        rarity="legend"
        verification="verified"
        data={makeCardData({
          specialCard: {
            type: "black_card",
            label: "Sovereign Edition",
          },
        })}
        size="md"
      />
    );

    expect(html).toContain("BLACK CARD");
    expect(html).toContain("VERIFIED");
    expect(html).toContain("TERVERIFIKASI EMAS");
    expect(html).toContain("VER-2026-0419");
  });

  it("omits Gold Verified Seal pills on unverified cards", () => {
    const html = renderToStaticMarkup(
      <EsportCard
        type="player"
        rarity="rookie"
        verification="unverified"
        data={makeCardData({ badgeNumber: undefined })}
        size="md"
      />
    );

    expect(html).not.toContain("TERVERIFIKASI EMAS");
    expect(html).not.toContain("VER-2026-0419");
  });

  it("enforces +4% atmospheric backdrop opacity default and anti-spam verification DB unique index & UI locks", () => {
    const backdropSrc = fs.readFileSync(
      path.join(ROOT_DIR, "apps/web/src/components/ui/EditorialBackdrop.tsx"),
      "utf8"
    );
    expect(backdropSrc).toContain('opacityClass = "opacity-[0.20]"');

    const migrationSrc = fs.readFileSync(
      path.join(
        ROOT_DIR,
        "supabase/migrations/20261223000009_v16_anti_spam_verification_unique_lock.sql"
      ),
      "utf8"
    );
    expect(migrationSrc).toContain("uq_verification_requests_one_active_per_profile");
    expect(migrationSrc).toContain("WHERE status IN ('submitted', 'under_review')");

    const editPageSrc = fs.readFileSync(
      path.join(ROOT_DIR, "apps/web/src/app/me/edit/page.tsx"),
      "utf8"
    );
    expect(editPageSrc).toContain("key={initialProfile.id}");

    const privacyPageSrc = fs.readFileSync(
      path.join(ROOT_DIR, "apps/web/src/app/me/privacy/page.tsx"),
      "utf8"
    );
    expect(privacyPageSrc).toContain("key={active.id}");

    const verifActionSrc = fs.readFileSync(
      path.join(ROOT_DIR, "apps/web/src/app/actions/verification.ts"),
      "utf8"
    );
    expect(verifActionSrc).toContain("23505");
    expect(verifActionSrc).toContain("under_review");
  });

  it("verifies both V16 super skills, all 16 social campaign PNG assets, and zero-em-dash marketing playbook exist", () => {
    const skillFiles = [
      ".agents/skills/esports-pro-graphic-designer-and-social-studio/SKILL.md",
      ".agents/skills/esports-growth-marketing-and-copywriter-director/SKILL.md",
    ];
    for (const rel of skillFiles) {
      expect(fs.existsSync(path.join(ROOT_DIR, rel))).toBe(true);
    }

    const pillars = [
      "01-brand-launch",
      "02-kartu-marawa-verified",
      "03-hologram-5-kasta",
      "04-klub-multi-divisi",
      "05-peta-19-wilayah-sumbar",
      "06-rating-esbr-v2",
      "07-turnamen-venue-berita",
      "08-sponsorship-partner",
    ];

    for (const slug of pillars) {
      const postPath = path.join(ROOT_DIR, "marketing/social-pack-v16/posts", `${slug}-post.png`);
      const storyPath = path.join(ROOT_DIR, "marketing/social-pack-v16/stories", `${slug}-story.png`);
      expect(fs.existsSync(postPath)).toBe(true);
      expect(fs.existsSync(storyPath)).toBe(true);
      expect(fs.statSync(postPath).size).toBeGreaterThan(50_000);
      expect(fs.statSync(storyPath).size).toBeGreaterThan(50_000);
    }

    const playbook = fs.readFileSync(
      path.join(ROOT_DIR, "marketing/social-pack-v16/CAPTION_AND_CAMPAIGN_PLAYBOOK.md"),
      "utf8"
    );
    expect(playbook).not.toContain("\u2014");
    expect(playbook).toContain("@esport.sumbar");
    expect(playbook).toContain("0895-1423-6189");
    expect(playbook).toContain("esportssumbar@gmail.com");
    expect(playbook.toLowerCase()).not.toContain("youtube.com/");
  });
});
