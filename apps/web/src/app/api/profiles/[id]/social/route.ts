import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfileSocialSnapshot } from "@/lib/services/social";
import {
  checkSlidingRateLimit,
  extractClientIp,
  isValidUuid,
} from "@/lib/security/hardening";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, error: "ID profil tidak valid." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    let viewerAccountId: string | null = null;
    try {
      const supabase = await createClient();
      const { data: authData } = await supabase.auth.getUser();
      viewerAccountId = authData?.user?.id || null;
    } catch {
      viewerAccountId = null;
    }

    const snapshot = await getProfileSocialSnapshot(id, viewerAccountId);
    return NextResponse.json(
      { success: true, snapshot },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("GET /api/profiles/[id]/social error:", err);
    return NextResponse.json(
      { success: false, error: "Gagal memuat data sosial profil." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetProfileId } = await context.params;
    if (!isValidUuid(targetProfileId)) {
      return NextResponse.json(
        { success: false, error: "ID profil target tidak valid." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createClient();
    const { data: authData, error: authErr } = await supabase.auth.getUser();
    if (authErr || !authData?.user) {
      return NextResponse.json(
        { success: false, error: "Silakan masuk ke akun Anda terlebih dahulu.", requireLogin: true },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const viewerAccountId = authData.user.id;
    const ip = extractClientIp(request.headers);
    const rateCheck = checkSlidingRateLimit(`social:${viewerAccountId}:${ip}`, 40, 60_000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: "Terlalu banyak aksi dalam waktu singkat. Coba sebentar lagi." },
        { status: 429, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json().catch(() => ({}));
    const action = body?.action;
    if (action !== "toggle_like" && action !== "toggle_connect") {
      return NextResponse.json(
        { success: false, error: "Aksi sosial tidak dikenali." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient() as any;

    const [{ data: callerAccount }, { data: targetProfile }, { data: viewerProfiles }] = await Promise.all([
      admin
        .from("accounts")
        .select("id, is_active")
        .eq("id", viewerAccountId)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("id, account_id, entity_type, display_name, ign, slug, is_published, verification_status")
        .eq("id", targetProfileId)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("id, entity_type, display_name, ign, slug")
        .eq("account_id", viewerAccountId)
        .order("created_at", { ascending: true })
        .limit(10),
    ]);

    if (callerAccount && callerAccount.is_active === false) {
      return NextResponse.json(
        { success: false, error: "Akun Anda tidak aktif dan tidak dapat melakukan interaksi sosial." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (!targetProfile || !targetProfile.is_published || targetProfile.verification_status === "suspended") {
      return NextResponse.json(
        { success: false, error: "Profil target tidak ditemukan atau tidak aktif." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (targetProfile.account_id === viewerAccountId) {
      return NextResponse.json(
        {
          success: false,
          error:
            action === "toggle_like"
              ? "Anda tidak dapat menyukai profil milik sendiri."
              : "Anda tidak dapat terhubung dengan profil milik sendiri.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const viewerProfileList: any[] = viewerProfiles || [];
    const primaryPersonalProfile =
      viewerProfileList.find((p) => p.entity_type === "player") ||
      viewerProfileList.find((p) => p.entity_type === "coach") ||
      viewerProfileList[0] ||
      null;

    const actorName =
      primaryPersonalProfile?.ign ||
      primaryPersonalProfile?.display_name ||
      authData.user.user_metadata?.full_name ||
      authData.user.email?.split("@")[0] ||
      "Anggota Sumbar";
    const actorUrl = primaryPersonalProfile?.slug
      ? `/${primaryPersonalProfile.entity_type}/${primaryPersonalProfile.slug}`
      : `/player/${targetProfile.slug}`;

    let isNowActive = false;

    if (action === "toggle_like") {
      // Semua akun terdaftar (Player, Coach, Tim, EO, dll.) boleh memberi 1 Like per profil
      const { data: existingLike, error: checkErr } = await admin
        .from("profile_likes")
        .select("profile_id")
        .eq("profile_id", targetProfileId)
        .eq("liker_account_id", viewerAccountId)
        .maybeSingle();

      if (checkErr && (checkErr.code === "42P01" || checkErr.code === "PGRST205")) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Tabel Like Profil belum tersedia di database. Admin perlu menjalankan migrasi SQL V11 di Supabase.",
          },
          { status: 503, headers: NO_STORE_HEADERS }
        );
      }

      if (existingLike) {
        await admin
          .from("profile_likes")
          .delete()
          .eq("profile_id", targetProfileId)
          .eq("liker_account_id", viewerAccountId);
        isNowActive = false;
      } else {
        const { error: insErr } = await admin.from("profile_likes").insert({
          profile_id: targetProfileId,
          liker_account_id: viewerAccountId,
          liker_profile_id: primaryPersonalProfile?.id || null,
        });
        if (insErr && insErr.code !== "23505") {
          return NextResponse.json(
            { success: false, error: insErr.message },
            { status: 500, headers: NO_STORE_HEADERS }
          );
        }
        isNowActive = true;

        // Best-effort in-app notification to profile owner (skip duplicate on 23505 race)
        if (!insErr && targetProfile.account_id) {
          const nowIso = new Date().toISOString();
          await admin
            .from("notifications_queue")
            .insert({
              id: crypto.randomUUID(),
              account_id: targetProfile.account_id,
              type: "profile_liked",
              payload_jsonb: {
                channel: "in_app",
                title: `${actorName} menyukai profil Anda`,
                body: `${actorName} memberikan Like pada profil ${targetProfile.ign || targetProfile.display_name}.`,
                actionUrl: actorUrl,
                is_read: false,
                metadata: {
                  targetProfileId,
                  actorAccountId: viewerAccountId,
                  actorProfileId: primaryPersonalProfile?.id || null,
                },
              },
              status: "sent",
              sent_at: nowIso,
              created_at: nowIso,
            })
            .then(() => {}, () => {});
        }
      }
    } else {
      // action === "toggle_connect" (1-way instant connection between players)
      if (!primaryPersonalProfile?.id) {
        return NextResponse.json(
          {
            success: false,
            error: "Lengkapi pembuatan kartu profil Anda terlebih dahulu sebelum terhubung dengan player lain.",
          },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const { data: existingConn, error: checkErr } = await admin
        .from("player_connections")
        .select("target_profile_id")
        .eq("follower_account_id", viewerAccountId)
        .eq("target_profile_id", targetProfileId)
        .maybeSingle();

      if (checkErr && (checkErr.code === "42P01" || checkErr.code === "PGRST205")) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Tabel Koneksi Pertemanan belum tersedia di database. Admin perlu menjalankan migrasi SQL V11 di Supabase.",
          },
          { status: 503, headers: NO_STORE_HEADERS }
        );
      }

      if (existingConn) {
        await admin
          .from("player_connections")
          .delete()
          .eq("follower_account_id", viewerAccountId)
          .eq("target_profile_id", targetProfileId);
        isNowActive = false;
      } else {
        const { error: insErr } = await admin.from("player_connections").insert({
          follower_account_id: viewerAccountId,
          follower_profile_id: primaryPersonalProfile.id,
          target_profile_id: targetProfileId,
        });
        if (insErr && insErr.code !== "23505") {
          return NextResponse.json(
            { success: false, error: insErr.message },
            { status: 500, headers: NO_STORE_HEADERS }
          );
        }
        isNowActive = true;

        if (!insErr && targetProfile.account_id) {
          const nowIso = new Date().toISOString();
          await admin
            .from("notifications_queue")
            .insert({
              id: crypto.randomUUID(),
              account_id: targetProfile.account_id,
              type: "player_connected",
              payload_jsonb: {
                channel: "in_app",
                title: `Koneksi Baru: ${actorName}`,
                body: `${actorName} kini terhubung sebagai teman pada profil Anda. Kunjungi profilnya untuk terhubung balik!`,
                actionUrl: actorUrl,
                is_read: false,
                metadata: {
                  targetProfileId,
                  actorAccountId: viewerAccountId,
                  actorProfileId: primaryPersonalProfile.id,
                },
              },
              status: "sent",
              sent_at: nowIso,
              created_at: nowIso,
            })
            .then(() => {}, () => {});
        }
      }
    }

    const snapshot = await getProfileSocialSnapshot(targetProfileId, viewerAccountId);
    return NextResponse.json(
      { success: true, active: isNowActive, snapshot },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("POST /api/profiles/[id]/social error:", err);
    return NextResponse.json(
      { success: false, error: "Terjadi gangguan saat memproses aksi sosial." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
