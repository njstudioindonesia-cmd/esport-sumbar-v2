import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  checkSlidingRateLimit,
  extractClientIp,
  isValidUuid,
} from "@/lib/security/hardening";

const VALID_EVENT_TYPES = new Set(["impression", "click"]);
const VALID_DEVICE_TYPES = new Set(["desktop", "mobile"]);

function sanitizePlacementSlot(raw: unknown): string {
  if (typeof raw !== "string") return "home_premium_prime";
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  return cleaned || "home_premium_prime";
}

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request.headers);
    const rate = checkSlidingRateLimit(`ads-track:${ip}`, 30, 60 * 1000);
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
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Payload tidak valid." },
        { status: 400 }
      );
    }

    const bannerId = (body as Record<string, unknown>).bannerId;
    const eventType = (body as Record<string, unknown>).eventType;
    const deviceType = (body as Record<string, unknown>).deviceType;
    const placementSlot = sanitizePlacementSlot(
      (body as Record<string, unknown>).placementSlot
    );

    if (!isValidUuid(bannerId)) {
      return NextResponse.json(
        { success: false, error: "ID banner tidak valid." },
        { status: 400 }
      );
    }

    if (typeof eventType !== "string" || !VALID_EVENT_TYPES.has(eventType)) {
      return NextResponse.json(
        { success: false, error: "Tipe event tidak valid." },
        { status: 400 }
      );
    }

    if (typeof deviceType !== "string" || !VALID_DEVICE_TYPES.has(deviceType)) {
      return NextResponse.json(
        { success: false, error: "Tipe perangkat tidak valid." },
        { status: 400 }
      );
    }

    const admin = createAdminClient() as any;
    const { data, error } = await admin.rpc("record_ad_metric", {
      p_banner_id: bannerId.trim(),
      p_event_type: eventType,
      p_placement_slot: placementSlot,
      p_device_type: deviceType,
    });

    if (error) {
      return NextResponse.json({ success: false, tracked: false }, { status: 200 });
    }

    return NextResponse.json({ success: Boolean(data), tracked: Boolean(data) });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal mencatat statistik iklan." },
      { status: 500 }
    );
  }
}
