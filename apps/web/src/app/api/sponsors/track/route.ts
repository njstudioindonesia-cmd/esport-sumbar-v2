import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  checkSlidingRateLimit,
  extractClientIp,
  isValidUuid,
} from "@/lib/security/hardening";

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request.headers);
    const rate = checkSlidingRateLimit(`sponsors-track:${ip}`, 30, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: "Terlalu banyak permintaan pelacakan." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const sponsorId =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).sponsorId
        : null;

    if (!isValidUuid(sponsorId)) {
      return NextResponse.json(
        { success: false, error: "ID sponsor tidak valid." },
        { status: 400 }
      );
    }

    const admin = createAdminClient() as any;
    const { data, error } = await admin.rpc("record_sponsor_click", {
      p_sponsor_id: sponsorId.trim(),
    });

    if (error) {
      return NextResponse.json({ success: false, tracked: false }, { status: 200 });
    }

    return NextResponse.json({ success: Boolean(data), tracked: Boolean(data) });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal mencatat klik sponsor." },
      { status: 500 }
    );
  }
}
