import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  getUserNotifications,
  markAllNotificationsAsRead,
  setNotificationReadStatus,
} from "@/lib/services/notifications";
import { isValidUuid } from "@/lib/security/hardening";
import { CORRELATION_HEADER, getOrGenerateCorrelationId } from "@esport-sumbar/lib";

function getScopedNotificationClient(isPlaceholder: boolean, fallbackClient: any) {
  if (isPlaceholder || process.env.NODE_ENV === "test") {
    return fallbackClient;
  }
  try {
    // Dipanggil HANYA setelah supabase.auth.getUser() terverifikasi dan seluruh query
    // selalu dikunci dengan .eq("account_id", accountId). Menghindari pemblokiran RLS UPDATE.
    return createAdminClient();
  } catch {
    return fallbackClient;
  }
}

export async function GET(req: NextRequest) {
  const correlationId = getOrGenerateCorrelationId(req.headers);

  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");
    let accountId = authData?.user?.id;

    if (!accountId) {
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return NextResponse.json(
          { error: "Akses ditolak: Silakan masuk ke akun Anda." },
          {
            status: 401,
            headers: {
              [CORRELATION_HEADER]: correlationId,
              "Cache-Control": "no-store, max-age=0",
            },
          }
        );
      }
    }

    const { searchParams } = new URL(req.url);
    const parsedLimit = parseInt(searchParams.get("limit") || "30", 10);
    const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(100, parsedLimit)) : 30;

    const dbClient = getScopedNotificationClient(isPlaceholder, supabase);
    const notifications = await getUserNotifications(accountId, limit, dbClient);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json(
      { notifications, unreadCount },
      {
        status: 200,
        headers: {
          [CORRELATION_HEADER]: correlationId,
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan internal";
    return NextResponse.json(
      { error: errorMsg },
      {
        status: 500,
        headers: {
          [CORRELATION_HEADER]: correlationId,
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const correlationId = getOrGenerateCorrelationId(req.headers);

  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");
    let accountId = authData?.user?.id;

    if (!accountId) {
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return NextResponse.json(
          { error: "Akses ditolak: Silakan masuk ke akun Anda." },
          {
            status: 401,
            headers: {
              [CORRELATION_HEADER]: correlationId,
              "Cache-Control": "no-store, max-age=0",
            },
          }
        );
      }
    }

    const body = await req.json().catch(() => ({}));
    const dbClient = getScopedNotificationClient(isPlaceholder, supabase);

    // 1. Mode massal: Tandai seluruh notifikasi belum terbaca milik akun ini sekaligus
    if (body?.markAll === true) {
      const bulkResult = await markAllNotificationsAsRead(accountId, dbClient);
      if (!bulkResult.success) {
        return NextResponse.json(
          { success: false, error: "Gagal menandai seluruh notifikasi sebagai dibaca." },
          {
            status: 500,
            headers: {
              [CORRELATION_HEADER]: correlationId,
              "Cache-Control": "no-store, max-age=0",
            },
          }
        );
      }
      return NextResponse.json(
        { success: true, updatedCount: bulkResult.updatedCount },
        {
          status: 200,
          headers: {
            [CORRELATION_HEADER]: correlationId,
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    // 2. Mode tunggal: ubah status isRead (default true) satu notifikasi milik akun ini
    const notificationId = typeof body?.id === "string" ? body.id.trim() : "";
    if (!notificationId || (!isPlaceholder && !isValidUuid(notificationId))) {
      return NextResponse.json(
        { error: "ID notifikasi tidak valid atau wajib disertakan." },
        {
          status: 400,
          headers: {
            [CORRELATION_HEADER]: correlationId,
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    const nextIsRead = typeof body?.isRead === "boolean" ? body.isRead : true;
    const updated = await setNotificationReadStatus(notificationId, accountId, nextIsRead, dbClient);

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Notifikasi tidak ditemukan atau gagal diperbarui." },
        {
          status: 404,
          headers: {
            [CORRELATION_HEADER]: correlationId,
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    return NextResponse.json(
      { success: true, id: notificationId, isRead: nextIsRead },
      {
        status: 200,
        headers: {
          [CORRELATION_HEADER]: correlationId,
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan internal";
    return NextResponse.json(
      { error: errorMsg },
      {
        status: 500,
        headers: {
          [CORRELATION_HEADER]: correlationId,
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }
}
