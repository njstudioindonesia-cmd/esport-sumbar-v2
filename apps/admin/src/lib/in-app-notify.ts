import crypto from "crypto";

export interface AdminInAppNotificationInput {
  accountId: string | null | undefined;
  type: string;
  title: string;
  body: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface AdminInAppNotificationResult {
  success: boolean;
  id?: string;
  skipped?: boolean;
  error?: string;
}

/**
 * Mengirim notifikasi dalam-aplikasi (in_app) ke public.notifications_queue
 * dengan skema 7 kolom resmi serta pengecekan error ketat agar kegagalan
 * tidak pernah terlewat secara diam-diam.
 */
export async function sendAdminInAppNotification(
  admin: any,
  input: AdminInAppNotificationInput
): Promise<AdminInAppNotificationResult> {
  const accountId = typeof input.accountId === "string" ? input.accountId.trim() : "";
  if (!accountId) {
    return { success: false, skipped: true, error: "accountId tidak tersedia." };
  }

  const notifId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  const payload = {
    channel: "in_app" as const,
    title: input.title,
    body: input.body,
    actionUrl: input.actionUrl || undefined,
    is_read: false,
    metadata: input.metadata || {},
  };

  try {
    const { error } = await admin.from("notifications_queue").insert({
      id: notifId,
      account_id: accountId,
      type: input.type,
      payload_jsonb: payload,
      status: "sent",
      sent_at: nowIso,
      created_at: nowIso,
    });

    if (error) {
      console.error("[admin:in-app-notify] Gagal menyimpan notifikasi in_app:", {
        accountId,
        type: input.type,
        code: error.code,
        message: error.message,
      });
      return { success: false, error: error.message };
    }

    return { success: true, id: notifId };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Kesalahan tak terduga saat mengirim notifikasi.";
    console.error("[admin:in-app-notify] Pengecualian saat menyimpan notifikasi in_app:", {
      accountId,
      type: input.type,
      message,
    });
    return { success: false, error: message };
  }
}
