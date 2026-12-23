import { describe, it, expect } from "vitest";
import { safeAsync } from "@/lib/resilience/safe-async";
import { createEmptySocialSnapshot } from "@/types/social";

describe("V11 Fault Isolation (safeAsync) — Zero Cascading Errors Across Sections", () => {
  it("returns the resolved value normally when an operation succeeds", async () => {
    const val = await safeAsync(async () => ({ ok: true, count: 42 }), { ok: false, count: 0 });
    expect(val).toEqual({ ok: true, count: 42 });
  });

  it("isolates a throwing module and returns fallback without crashing peer promises", async () => {
    const [healthyA, brokenB, healthyC] = await Promise.all([
      safeAsync(async () => "tournaments-ok", "fallback-a"),
      safeAsync(async () => {
        throw new Error("Simulated Supabase Ads outage");
      }, ["fallback-ad"]),
      safeAsync(async () => "leaderboard-ok", "fallback-c"),
    ]);

    expect(healthyA).toBe("tournaments-ok");
    expect(brokenB).toEqual(["fallback-ad"]);
    expect(healthyC).toBe("leaderboard-ok");
  });

  it("enforces timeout isolation so a hanging upstream never stalls the whole page", async () => {
    const slowRes = await safeAsync(
      () => new Promise<string>((resolve) => setTimeout(() => resolve("too-late"), 300)),
      "timeout-fallback",
      "SlowServiceTest",
      30
    );
    expect(slowRes).toBe("timeout-fallback");
  });
});

describe("V11 Player Social Snapshot — Safe Defaults & Zero-Crash Structure", () => {
  it("creates a clean zero-state social snapshot when tables are empty or unmigrated", () => {
    const snap = createEmptySocialSnapshot("profile-123", true);
    expect(snap.profileId).toBe("profile-123");
    expect(snap.likesCount).toBe(0);
    expect(snap.followersCount).toBe(0);
    expect(snap.followingCount).toBe(0);
    expect(snap.viewerHasLiked).toBe(false);
    expect(snap.viewerIsConnected).toBe(false);
    expect(snap.followers).toEqual([]);
    expect(snap.following).toEqual([]);
    expect(snap.likers).toEqual([]);
    expect(snap.migrationRequired).toBe(true);
  });
});
