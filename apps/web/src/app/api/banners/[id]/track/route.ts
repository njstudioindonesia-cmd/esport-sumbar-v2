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
  if (typeof raw !== "string") return "home_top";
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  return cleaned || "home_top";
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = extractClientIp(request.headers);
    const rate = checkSlidingRateLimit(`banners-track:${ip}`, 30, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: "Terlalu banyak permintaan pelacakan banner." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const { id: bannerId } = await params;
    if (!isValidUuid(bannerId)) {
      return NextResponse.json(
        { success: false, error: "ID banner tidak valid." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawEvent =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).eventType
        : "impression";
    const rawDevice =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).deviceType
        : undefined;
    const placementSlot = sanitizePlacementSlot(
      body && typeof body === "object"
        ? (body as Record<string, unknown>).placementSlot
        : undefined
    );

    const eventType = typeof rawEvent === "string" ? rawEvent : "impression";
    if (!VALID_EVENT_TYPES.has(eventType)) {
      return NextResponse.json(
        { success: false, error: "Tipe event tidak valid." },
        { status: 400 }
      );
    }

    const deviceType =
      rawDevice === undefined
        ? "desktop"
        : typeof rawDevice === "string"
        ? rawDevice
        : "";
    if (!VALID_DEVICE_TYPES.has(deviceType)) {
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
      { success: false, error: "Gagal mencatat statistik banner." },
      { status: 500 }
    );
  }
}
