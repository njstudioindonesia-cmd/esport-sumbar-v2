import { SupabaseClient } from "@supabase/supabase-js";

export interface AuditLogEntry {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string;
  previousStatus?: string | null;
  newStatus?: string | null;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mencatat peristiwa administratif ke dalam tabel audit_logs (append-only)
 * menggunakan kolom skema PostgreSQL yang valid.
 */
export async function recordAuditLog(
  supabase: SupabaseClient,
  entry: AuditLogEntry
): Promise<{ success: boolean; error?: string }> {
  try {
    const actorAccountId = UUID_REGEX.test(entry.actorId || "") ? entry.actorId : null;
    const targetId = UUID_REGEX.test(entry.entityId || "") ? entry.entityId : null;
    const derivedReason =
      entry.reason ||
      (typeof entry.details?.reason === "string" ? entry.details.reason : null) ||
      `${entry.action} pada ${entry.entityType}`;

    const { error } = await supabase.from("audit_logs").insert({
      actor_account_id: actorAccountId,
      actor_role: entry.actorRole || "platform_admin",
      action: entry.action,
      target_type: entry.entityType,
      target_id: targetId,
      previous_status:
        entry.previousStatus ??
        (typeof entry.details?.previousStatus === "string" ? entry.details.previousStatus : null),
      new_status:
        entry.newStatus ??
        (typeof entry.details?.newStatus === "string" ? entry.details.newStatus : null),
      reason: derivedReason,
      actor_ip: entry.ipAddress || null,
      metadata_jsonb: {
        ...(entry.details || {}),
        raw_actor_id: actorAccountId ? undefined : entry.actorId,
        raw_target_id: targetId ? undefined : entry.entityId,
        user_agent: entry.userAgent || undefined,
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mencatat audit log" };
  }
}
