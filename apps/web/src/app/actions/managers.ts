"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  getProfileManagerRole,
  ORGANIZATION_ENTITY_TYPES,
} from "@/lib/services/managed-profiles";
import { checkSlidingRateLimit, isValidUuid } from "@/lib/security/hardening";
import type { EntityType } from "@/lib/supabase/database.types";

const coManagerEmailSchema = z
  .string()
  .trim()
  .min(5, "Format email tidak valid.")
  .max(254, "Alamat email terlalu panjang.")
  .email("Format alamat email tidak valid.")
  .refine((val) => !/[%*\s]/.test(val), "Alamat email mengandung karakter tidak diizinkan.");

export interface ProfileManagerItem {
  id: string;
  accountId: string;
  email: string;
  displayName: string;
  role: "owner" | "manager";
  createdAt: string;
}

async function sendManagerNotification(
  admin: ReturnType<typeof createAdminClient>,
  params: {
    accountId: string | null | undefined;
    type: string;
    title: string;
    body: string;
    actionUrl: string;
    metadata?: Record<string, unknown>;
  }
) {
  if (!params.accountId) return;
  try {
    const { error: notifErr } = await (admin as any).from("notifications_queue").insert({
      account_id: params.accountId,
      type: params.type,
      status: "sent",
      sent_at: new Date().toISOString(),
      payload_jsonb: {
        channel: "in_app",
        title: params.title,
        body: params.body,
        actionUrl: params.actionUrl,
        is_read: false,
        metadata: params.metadata || {},
      },
    });
    if (notifErr) {
      console.warn("[notify] notifications_queue insert error:", notifErr.message);
    }
  } catch (err: any) {
    console.warn("[notify] notifications_queue insert exception:", err?.message || err);
  }
}

export async function getProfileManagersAction(profileId: string): Promise<{
  success: boolean;
  managers: ProfileManagerItem[];
  error?: string;
}> {
  try {
    if (!isValidUuid(profileId)) {
      return { success: false, managers: [], error: "ID profil tidak valid." };
    }
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return { success: false, managers: [], error: "Unauthorized" };

    const callerRole = await getProfileManagerRole(authData.user.id, profileId);
    if (!callerRole) {
      return { success: false, managers: [], error: "Akses ditolak." };
    }

    const admin = createAdminClient();
    const managers: ProfileManagerItem[] = [];

    const { data: profile } = await admin
      .from("profiles")
      .select("id, account_id, created_at")
      .eq("id", profileId)
      .maybeSingle();

    try {
      const { data: rows, error } = await (admin as any)
        .from("profile_managers")
        .select("id, account_id, role, created_at")
        .eq("profile_id", profileId)
        .order("created_at", { ascending: true });

      if (!error && Array.isArray(rows) && rows.length > 0) {
        const accountIds = rows.map((r: any) => r.account_id);
        const [{ data: accs }, { data: profs }] = await Promise.all([
          admin.from("accounts").select("id, email").in("id", accountIds),
          admin.from("profiles").select("account_id, display_name, ign").in("account_id", accountIds),
        ]);

        const emailMap = new Map((accs || []).map((a: any) => [a.id, a.email]));
        const nameMap = new Map(
          (profs || []).map((p: any) => [p.account_id, p.ign || p.display_name])
        );

        rows.forEach((r: any) => {
          managers.push({
            id: r.id,
            accountId: r.account_id,
            email: emailMap.get(r.account_id) || "-",
            displayName: nameMap.get(r.account_id) || emailMap.get(r.account_id) || "Pengurus",
            role: r.role === "owner" ? "owner" : "manager",
            createdAt: r.created_at,
          });
        });
      } else if (profile?.account_id) {
        const { data: ownerAcc } = await admin
          .from("accounts")
          .select("id, email")
          .eq("id", profile.account_id)
          .maybeSingle();
        managers.push({
          id: `owner-${profile.account_id}`,
          accountId: profile.account_id,
          email: ownerAcc?.email || "-",
          displayName: ownerAcc?.email?.split("@")[0] || "Pemilik Utama",
          role: "owner",
          createdAt: profile.created_at,
        });
      }
    } catch {
      if (profile?.account_id) {
        const { data: ownerAcc } = await admin
          .from("accounts")
          .select("id, email")
          .eq("id", profile.account_id)
          .maybeSingle();
        managers.push({
          id: `owner-${profile.account_id}`,
          accountId: profile.account_id,
          email: ownerAcc?.email || "-",
          displayName: ownerAcc?.email?.split("@")[0] || "Pemilik Utama",
          role: "owner",
          createdAt: profile.created_at,
        });
      }
    }

    return { success: true, managers };
  } catch (err: any) {
    return { success: false, managers: [], error: err.message };
  }
}

export async function addCoManagerAction(
  profileId: string,
  targetEmail: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    if (!isValidUuid(profileId)) {
      return { success: false, error: "ID profil tidak valid." };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return { success: false, error: "Anda harus masuk ke akun." };

    const rate = checkSlidingRateLimit(`add-comanager:${authData.user.id}`, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak permintaan penambahan Co-Manager. Coba lagi beberapa menit lagi.",
      };
    }

    const emailParse = coManagerEmailSchema.safeParse(targetEmail);
    if (!emailParse.success) {
      return {
        success: false,
        error: emailParse.error.issues[0]?.message || "Format alamat email tidak valid.",
      };
    }
    const normalizedEmail = emailParse.data.toLowerCase();

    const callerRole = await getProfileManagerRole(authData.user.id, profileId);
    if (callerRole !== "owner") {
      return {
        success: false,
        error: "Hanya Pemilik Utama organisasi yang dapat menunjuk Co-Manager.",
      };
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, entity_type, display_name, slug")
      .eq("id", profileId)
      .single();

    if (!profile || !ORGANIZATION_ENTITY_TYPES.includes(profile.entity_type as EntityType)) {
      return {
        success: false,
        error: "Fitur Co-Manager hanya berlaku untuk profil organisasi (Tim, Komunitas, Venue, Kampus, Sekolah, atau Event Organizer).",
      };
    }

    const { data: targetAcc } = await admin
      .from("accounts")
      .select("id, email, is_active")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (!targetAcc || (targetAcc as any).is_active === false) {
      return {
        success: false,
        error: "Akun tidak ditemukan atau tidak aktif. Pastikan email sudah terdaftar di ESPORT SUMBAR.",
      };
    }

    const { error: insertErr } = await (admin as any).from("profile_managers").insert({
      profile_id: profileId,
      account_id: targetAcc.id,
      role: "manager",
      granted_by: authData.user.id,
    });

    if (insertErr) {
      if (insertErr.code === "23505") {
        return { success: false, error: "Akun tersebut sudah terdaftar sebagai pengurus profil ini." };
      }
      return {
        success: false,
        error: `Gagal menambahkan Co-Manager (pastikan migrasi SQL Gelombang 2 telah dijalankan): ${insertErr.message}`,
      };
    }

    await sendManagerNotification(admin, {
      accountId: targetAcc.id,
      type: "manager_added",
      title: "Ditambahkan sebagai Co-Manager",
      body: `Anda telah ditunjuk sebagai Co-Manager untuk membantu mengelola ${profile.display_name}.`,
      actionUrl: "/me/ecosystem",
      metadata: {
        profileId: profile.id,
        profileName: profile.display_name,
        entityType: profile.entity_type,
        grantedBy: authData.user.id,
      },
    });

    revalidatePath("/me/ecosystem");
    revalidatePath(`/${profile.entity_type}/${profile.slug}`);
    return {
      success: true,
      message: `${targetAcc.email} berhasil ditunjuk sebagai Co-Manager untuk ${profile.display_name}.`,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menambahkan Co-Manager." };
  }
}

export async function removeCoManagerAction(
  profileId: string,
  targetAccountId: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    if (!isValidUuid(profileId) || !isValidUuid(targetAccountId)) {
      return { success: false, error: "ID profil atau akun target tidak valid." };
    }
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return { success: false, error: "Anda harus masuk ke akun." };

    const callerRole = await getProfileManagerRole(authData.user.id, profileId);
    if (callerRole !== "owner") {
      return { success: false, error: "Hanya Pemilik Utama yang dapat mencabut hak Co-Manager." };
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, entity_type, display_name, slug")
      .eq("id", profileId)
      .maybeSingle();

    const { error } = await (admin as any)
      .from("profile_managers")
      .delete()
      .eq("profile_id", profileId)
      .eq("account_id", targetAccountId)
      .eq("role", "manager");

    if (error) return { success: false, error: error.message };

    await sendManagerNotification(admin, {
      accountId: targetAccountId,
      type: "manager_removed",
      title: "Akses Co-Manager Dicabut",
      body: `Hak akses Co-Manager Anda pada ${profile?.display_name || "profil organisasi"} telah dicabut oleh Pemilik Utama.`,
      actionUrl: "/me/card",
      metadata: {
        profileId,
        profileName: profile?.display_name || null,
        removedBy: authData.user.id,
      },
    });

    revalidatePath("/me/ecosystem");
    if (profile?.entity_type && profile?.slug) {
      revalidatePath(`/${profile.entity_type}/${profile.slug}`);
    }
    return { success: true, message: "Hak akses Co-Manager telah dicabut." };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mencabut Co-Manager." };
  }
}
