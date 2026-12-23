"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  checkSlidingRateLimit,
  extractClientIp,
  isValidUuid,
} from "@/lib/security/hardening";

async function resolveActionIp(): Promise<string> {
  try {
    const hdrs = await headers();
    return extractClientIp(hdrs);
  } catch {
    return "unknown";
  }
}

export async function submitProfileReportAction(input: {
  targetProfileId: string;
  category: string;
  details: string;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    if (!isValidUuid(input.targetProfileId)) {
      return { success: false, error: "Identitas profil target tidak valid." };
    }

    const cleanDetails = input.details?.trim();
    if (!cleanDetails || cleanDetails.length < 10) {
      return {
        success: false,
        error: "Mohon jelaskan detail laporan minimal 10 karakter agar dapat ditinjau tim moderasi.",
      };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const clientIp = await resolveActionIp();
    const rateKey = `action-report:${authData?.user?.id || clientIp}:${clientIp}`;
    const rate = checkSlidingRateLimit(rateKey, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak pengiriman laporan dalam waktu singkat. Coba lagi beberapa menit lagi.",
      };
    }

    const admin = createAdminClient();

    const { error } = await (admin as any).from("reports").insert({
      reporter_account_id: authData?.user?.id || null,
      target_type: "profile",
      target_id: input.targetProfileId,
      category: input.category || "data_palsu",
      reason: input.category || "data_palsu",
      description: cleanDetails.slice(0, 1000),
      status: "open",
    });

    if (error) {
      // Fallback bila kolom reason/description berbeda nama pada skema lama
      const { error: fallbackErr } = await (admin as any).from("reports").insert({
        reporter_account_id: authData?.user?.id || null,
        target_type: "profile",
        target_id: input.targetProfileId,
        reason: `[${input.category || "laporan"}] ${cleanDetails.slice(0, 900)}`,
        status: "open",
      });
      if (fallbackErr) {
        return { success: false, error: "Gagal mengirim laporan ke antrean moderasi." };
      }
    }

    revalidatePath("/reports");
    return {
      success: true,
      message: "Laporan telah masuk ke antrean moderasi Admin ESPORT SUMBAR.",
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Terjadi kendala saat menyimpan laporan.",
    };
  }
}

export async function submitContactInquiryAction(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const name = input.name?.trim();
    const email = input.email?.trim();
    const subject = input.subject?.trim();
    const message = input.message?.trim();

    if (!name || !email || !subject || !message) {
      return { success: false, error: "Semua kolom formulir kontak wajib diisi." };
    }
    if (!email.includes("@")) {
      return { success: false, error: "Format alamat email tidak valid." };
    }
    if (message.length < 15) {
      return { success: false, error: "Pesan minimal 15 karakter agar tim kami dapat membantu." };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const clientIp = await resolveActionIp();
    const rateKey = `action-contact:${authData?.user?.id || clientIp}:${clientIp}`;
    const rate = checkSlidingRateLimit(rateKey, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak pesan dikirim dalam waktu singkat. Coba lagi beberapa menit lagi.",
      };
    }

    const admin = createAdminClient();

    const formattedPayload = `[KONTAK: ${subject}] Dari: ${name} <${email}> | Pesan: ${message}`.slice(
      0,
      1500
    );

    const { error } = await (admin as any).from("reports").insert({
      reporter_account_id: authData?.user?.id || null,
      target_type: "contact",
      target_id: null,
      category: subject.slice(0, 60),
      reason: formattedPayload,
      description: message.slice(0, 1200),
      status: "open",
    });

    if (error) {
      // Fallback jika target_id wajib UUID pada skema tertentu
      const { error: auditErr } = await (admin as any).from("audit_logs").insert({
        actor_account_id: authData?.user?.id || null,
        actor_role: "user",
        action: "CONTACT_INQUIRY_SUBMITTED",
        target_type: "contact",
        target_id: null,
        reason: formattedPayload,
        metadata_jsonb: { name, email, subject, message: message.slice(0, 1200) },
      });

      if (auditErr) {
        return {
          success: false,
          error: "Gagal menyimpan pesan saat ini. Silakan kirim langsung ke esportssumbar@gmail.com.",
        };
      }
    }

    return {
      success: true,
      message: "Pesan Anda telah tercatat di sistem layanan ESPORT SUMBAR. Tim kami akan menghubungi melalui email Anda.",
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Gagal mengirim pesan.",
    };
  }
}
