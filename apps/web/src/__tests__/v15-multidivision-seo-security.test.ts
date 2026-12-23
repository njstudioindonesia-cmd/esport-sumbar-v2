import fs from "fs";
import path from "path";
import crypto from "crypto";
import { describe, it, expect } from "vitest";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import { getApplicableRulesForEntity, type RelationRuleItem } from "@/lib/services/relations";
import {
  isBlockedSsrfHost,
  sanitizeSafeUrl,
  escapePostgrestLike,
  sanitizePostgrestSearch,
  requiresAdminApproval,
} from "@/lib/security/hardening";
import { issueServiceToken, verifyServiceToken } from "@/lib/auth/service-token";
import { sanitizeUrl } from "../../../../packages/domain/src/cms/sanitizer";

describe("V15 Master Release: Brand Contact, Multi-Division Same-Game Rules, Security Hardening & Pitch Deck", () => {
  it("enforces official updated brand contact channels with zero YouTube or legacy emails", () => {
    expect(BRAND_CONTACT.email).toBe("esportssumbar@gmail.com");
    expect(BRAND_CONTACT.emailHref).toBe("mailto:esportssumbar@gmail.com");
    expect(BRAND_CONTACT.instagramHandle).toBe("@esport.sumbar");
    expect(BRAND_CONTACT.instagramUrl).toBe("https://instagram.com/esport.sumbar");
    expect(BRAND_CONTACT.whatsappRaw).toBe("089514236189");
    expect(BRAND_CONTACT.whatsappUrl).toBe("https://wa.me/6289514236189");
    expect(JSON.stringify(BRAND_CONTACT).toLowerCase()).not.toContain("youtube");
    expect(JSON.stringify(BRAND_CONTACT).toLowerCase()).not.toContain("halo@esportsumbar.id");
    expect(JSON.stringify(BRAND_CONTACT).toLowerCase()).not.toContain("privasi@esportsumbar.id");
  });

  it("restores strict same-game requirement for player/coach <-> team while keeping community/venue/organizer flexible", () => {
    const sampleRules: RelationRuleItem[] = [
      {
        id: "r-pt",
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
        id: "r-ct",
        sourceEntityType: "coach",
        targetEntityType: "team",
        relationType: "pelatih",
        requiresApproval: true,
        maxActiveLimit: 3,
        targetMaxActiveLimit: 3,
        gameMatchRequired: false,
        isActive: true,
      },
      {
        id: "r-pc",
        sourceEntityType: "player",
        targetEntityType: "community",
        relationType: "anggota",
        requiresApproval: true,
        maxActiveLimit: 5,
        targetMaxActiveLimit: null,
        gameMatchRequired: false,
        isActive: true,
      },
      {
        id: "r-pca",
        sourceEntityType: "player",
        targetEntityType: "campus",
        relationType: "mahasiswa",
        requiresApproval: true,
        maxActiveLimit: 2,
        targetMaxActiveLimit: null,
        gameMatchRequired: false,
        isActive: true,
      },
    ];

    const playerOpts = getApplicableRulesForEntity(sampleRules, "player");
    const coachOpts = getApplicableRulesForEntity(sampleRules, "coach");

    const playerTeam = playerOpts.find((o) => o.counterpartyEntityType === "team");
    const coachTeam = coachOpts.find((o) => o.counterpartyEntityType === "team");
    const playerCommunity = playerOpts.find((o) => o.counterpartyEntityType === "community");
    const playerCampus = playerOpts.find((o) => o.counterpartyEntityType === "campus");

    expect(playerTeam?.gameMatchRequired).toBe(true);
    expect(coachTeam?.gameMatchRequired).toBe(true);
    expect(playerCommunity?.gameMatchRequired).toBe(false);
    expect(playerCampus?.gameMatchRequired).toBe(false);
  });

  it("blocks IPv6 loopback, link-local, ULA, IPv4-mapped IPv6, and CGNAT SSRF targets", () => {
    expect(isBlockedSsrfHost("::1")).toBe(true);
    expect(isBlockedSsrfHost("[::1]")).toBe(true);
    expect(isBlockedSsrfHost("fe80::1")).toBe(true);
    expect(isBlockedSsrfHost("fc00::dead:beef")).toBe(true);
    expect(isBlockedSsrfHost("fd12:3456::1")).toBe(true);
    expect(isBlockedSsrfHost("::ffff:127.0.0.1")).toBe(true);
    expect(isBlockedSsrfHost("100.64.0.1")).toBe(true);
    expect(isBlockedSsrfHost("100.127.255.254")).toBe(true);
    expect(isBlockedSsrfHost("169.254.169.254")).toBe(true);

    // Public domains stay allowed
    expect(isBlockedSsrfHost("instagram.com")).toBe(false);
    expect(isBlockedSsrfHost("youtube.com")).toBe(false);
    expect(sanitizeSafeUrl("https://instagram.com/esport.sumbar")).toBe(
      "https://instagram.com/esport.sumbar"
    );
    expect(sanitizeSafeUrl("https://100.64.0.5/internal")).toBeNull();
    expect(sanitizeSafeUrl("https://[::1]/admin")).toBeNull();
  });

  it("blocks protocol-relative // and dangerous schemes in CMS sanitizer and escapes PostgREST filters", () => {
    expect(sanitizeUrl("//evil.example/phish")).toBeNull();
    expect(sanitizeUrl("/\\evil.example/phish")).toBeNull();
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html,<h1>x</h1>")).toBeNull();
    expect(sanitizeUrl("https://esport-sumbar-v2.vercel.app/explore")).toBe(
      "https://esport-sumbar-v2.vercel.app/explore"
    );

    expect(escapePostgrestLike("100%_test\\name")).toBe("100\\%\\_test\\\\name");
    expect(sanitizePostgrestSearch("foo,bar(baz)%*")).toBe("foo bar baz");
  });

  it("enforces mandatory exp claim on internal service tokens and Admin approval for org entities", () => {
    const valid = issueServiceToken("svc-test", ["internal:read"], 120, "secret-v15");
    expect(verifyServiceToken(valid, "secret-v15").valid).toBe(true);

    // Construct a signed token missing `exp` to verify rejection
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({
        sub: "svc-no-exp",
        iss: "esportsumbar-bff",
        aud: "esportsumbar-internal",
        iat: Math.floor(Date.now() / 1000),
      })
    ).toString("base64url");
    const sig = crypto
      .createHmac("sha256", "secret-v15")
      .update(`${header}.${payload}`)
      .digest("base64url");
    const noExpResult = verifyServiceToken(`${header}.${payload}.${sig}`, "secret-v15");
    expect(noExpResult.valid).toBe(false);

    expect(requiresAdminApproval("organizer")).toBe(true);
    expect(requiresAdminApproval("venue")).toBe(true);
    expect(requiresAdminApproval("community")).toBe(true);
    expect(requiresAdminApproval("school")).toBe(true);
    expect(requiresAdminApproval("campus")).toBe(true);
    expect(requiresAdminApproval("player")).toBe(false);
    expect(requiresAdminApproval("team")).toBe(false);
  });

  it("verifies borderless SponsorLogoStrip, generated backdrops, V15 SQL migration, and Executive Pitch Deck PDF exist", () => {
    const rootDir = path.resolve(__dirname, "../../../..");
    const sponsorSrc = fs.readFileSync(
      path.join(rootDir, "apps/web/src/components/ads/SponsorLogoStrip.tsx"),
      "utf8"
    );
    expect(sponsorSrc).not.toContain("bg-white/[0.03]");
    expect(sponsorSrc).not.toContain("rounded-xl border");

    const backdrops = ["arena-backdrop.webp", "topo-backdrop.webp", "media-backdrop.webp"];
    for (const file of backdrops) {
      const fullPath = path.join(rootDir, "apps/web/public/images/backdrops", file);
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(fs.statSync(fullPath).size).toBeGreaterThan(2000);
    }

    const migrationPath = path.join(
      rootDir,
      "supabase/migrations/20261223000008_v15_multidivision_teams_and_ethical_security_rls.sql"
    );
    expect(fs.existsSync(migrationPath)).toBe(true);

    const pdfPath = path.join(rootDir, "docs/ESPORT_SUMBAR_Proposal_Presentasi_2026.pdf");
    expect(fs.existsSync(pdfPath)).toBe(true);
    expect(fs.statSync(pdfPath).size).toBeGreaterThan(100_000);
  });
});
