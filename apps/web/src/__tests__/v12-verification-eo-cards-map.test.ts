import { describe, it, expect } from "vitest";
import { validateRawImageFile } from "@/lib/media/client-image";
import { validateVerificationEvidence } from "@/lib/services/verification/validator";
import { organizerAttributesSchema } from "@/lib/entities/schemas";
import { SUMBAR_REGION_GEOMETRIES } from "@/data/sumbar-map-geometry";
import { REGIONS_DETAIL } from "@/data/regions";
import { getSpecialCardMeta } from "@esport-sumbar/domain";

describe("V12 Verification Evidence Upload & Validator", () => {
  it("accepts valid JPG, PNG, WebP files even with uppercase names or empty browser MIME", () => {
    const jpgFile = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "bukti_akun.JPG", {
      type: "",
    });
    const pngFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "screenshot.PNG", {
      type: "image/x-png",
    });
    const webpFile = new File([new Uint8Array([0x52, 0x49, 0x46, 0x46])], "foto.webp", {
      type: "image/webp",
    });
    const badFile = new File([new Uint8Array([0x4d, 0x5a])], "malware.exe", {
      type: "application/octet-stream",
    });

    expect(validateRawImageFile(jpgFile).ok).toBe(true);
    expect(validateRawImageFile(pngFile).ok).toBe(true);
    expect(validateRawImageFile(webpFile).ok).toBe(true);
    expect(validateRawImageFile(badFile).ok).toBe(false);
  });

  it("accepts owner-scoped private storage paths (accountId/profileId/uuid.jpg) and blocks path traversal", () => {
    const validPrivate = validateVerificationEvidence({
      accountId: "11111111-2222-3333-4444-555555555555",
      profileId: "prof-1",
      entityType: "player",
      regionId: "reg-pdg",
      evidenceFiles: [
        {
          name: "bukti-mlbb.jpg",
          path: "11111111-2222-3333-4444-555555555555/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/file.jpg",
          url: "11111111-2222-3333-4444-555555555555/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/file.jpg",
          size: "120 KB",
        },
      ],
    });
    expect(validPrivate.isValid).toBe(true);
    expect(validPrivate.errors).toHaveLength(0);

    const traversal = validateVerificationEvidence({
      accountId: "11111111-2222-3333-4444-555555555555",
      profileId: "prof-1",
      entityType: "player",
      regionId: "reg-pdg",
      evidenceFiles: [
        {
          name: "bad.jpg",
          url: "../other-account/secret.jpg",
          size: "1 KB",
        },
      ],
    });
    expect(traversal.isValid).toBe(false);
  });
});

describe("V12 Strict Anti-Fraud Event Organizer Schema", () => {
  it("accepts complete valid EO application attributes", () => {
    const parsed = organizerAttributesSchema.safeParse({
      organization_type: "Event Organizer Independen",
      founded_year: 2023,
      coverage_area: "Se-Sumatera Barat",
      focus_game: "multi",
      manager_name: "Budi Santoso",
      manager_role: "Founder / Pemilik",
      portfolio_url: "https://instagram.com/minangesportcup",
      experience_summary:
        "Berpengalaman menyelenggarakan 6 turnamen komunitas MLBB dan PUBG Mobile di Kota Padang dengan sistem bracket transparan.",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects incomplete or empty EO payloads", () => {
    const parsed = organizerAttributesSchema.safeParse({
      organization_type: "Event Organizer Independen",
      founded_year: 2024,
      coverage_area: "Se-Sumatera Barat",
      focus_game: "multi",
      manager_name: "",
      manager_role: "",
      portfolio_url: "",
      experience_summary: "pendek",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("V12 West Sumatra 19-Region Map Geometry & Special Card Registry Parity", () => {
  it("matches all 19 canonical Sumbar Kabupaten/Kota codes and slugs 1-to-1", () => {
    expect(SUMBAR_REGION_GEOMETRIES).toHaveLength(19);
    const geomCodes = new Set(SUMBAR_REGION_GEOMETRIES.map((g) => g.code));
    const geomSlugs = new Set(SUMBAR_REGION_GEOMETRIES.map((g) => g.slug));

    for (const region of REGIONS_DETAIL) {
      expect(geomCodes.has(region.code)).toBe(true);
      expect(geomSlugs.has(region.slug)).toBe(true);
    }

    for (const g of SUMBAR_REGION_GEOMETRIES) {
      expect(g.path.trim().length).toBeGreaterThan(10);
    }
  });

  it("resolves all 5 special hologram tiers in strict hierarchy rank order", () => {
    const black = getSpecialCardMeta("black_card");
    const legends = getSpecialCardMeta("legends");
    const pro = getSpecialCardMeta("pro");
    const official = getSpecialCardMeta("official");
    const gold = getSpecialCardMeta("gold_esb");

    expect(black?.kastaRank).toBe(1);
    expect(legends?.kastaRank).toBe(2);
    expect(pro?.kastaRank).toBe(3);
    expect(official?.kastaRank).toBe(4);
    expect(gold?.kastaRank).toBe(5);
  });
});
