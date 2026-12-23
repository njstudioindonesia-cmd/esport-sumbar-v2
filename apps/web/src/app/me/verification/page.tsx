import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  ArrowUpRight,
  FileCheck2,
  ShieldAlert,
} from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { VerificationSubmitButton } from "@/components/verification/VerificationSubmitButton";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getUserEcosystem } from "@/lib/services/relations";
import { uploadEvidenceAction } from "@/app/actions/upload";
import { submitVerificationAction } from "@/app/actions/verification";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export const metadata: Metadata = {
  title: "Verifikasi 1 Pintu Resmi",
  description:
    "Ajukan verifikasi resmi 1 pintu ESPORT SUMBAR dengan bukti non-KTP untuk membuka Lencana Emas serta tier Elite dan Legend.",
};

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "EO",
};

const ENTITY_BADGE_CLASSES: Record<string, string> = {
  player: "bg-[#D91147]/20 text-[#FF8CA8] border-[#D91147]/45",
  coach: "bg-sky-500/20 text-sky-300 border-sky-400/40",
  team: "bg-violet-500/20 text-violet-300 border-violet-400/40",
  organizer: "bg-[#D8A93A]/20 text-[#F3D27A] border-[#D8A93A]/45",
  community: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  venue: "bg-cyan-500/20 text-cyan-300 border-cyan-400/40",
  campus: "bg-indigo-500/20 text-indigo-300 border-indigo-400/40",
  school: "bg-teal-500/20 text-teal-300 border-teal-400/40",
};

type LiveVerificationKey =
  | "verified"
  | "pending"
  | "revision_requested"
  | "rejected"
  | "suspended"
  | "unverified";

const LIVE_STATUS_META: Record<
  LiveVerificationKey,
  { dot: string; label: string; textClass: string }
> = {
  verified: {
    dot: "bg-[#D8A93A]",
    label: "Terverifikasi",
    textClass: "text-[#D8A93A]",
  },
  pending: {
    dot: "bg-[#E59A2D]",
    label: "Ditinjau",
    textClass: "text-[#FBBF24]",
  },
  revision_requested: {
    dot: "bg-[#FF6B63]",
    label: "Revisi",
    textClass: "text-[#FF6B63]",
  },
  rejected: {
    dot: "bg-[#FF6B63]",
    label: "Ditolak",
    textClass: "text-[#FF6B63]",
  },
  suspended: {
    dot: "bg-[#D92D20]",
    label: "Ditangguhkan",
    textClass: "text-[#FCA5A5]",
  },
  unverified: {
    dot: "bg-[#6B7280]",
    label: "Belum",
    textClass: "text-[#A8ABB6]",
  },
};

const ACCEPTED_EVIDENCE_GUIDE = [
  {
    role: "Atlet & Pelatih",
    items:
      "Tangkapan layar profil in-game (menampilkan IGN & User ID), kartu pelajar/mahasiswa, atau sertifikat kepelatihan.",
  },
  {
    role: "Tim & Komunitas",
    items:
      "Daftar pengurus aktif, tangkapan layar grup resmi komunitas/tim, atau dokumentasi partisipasi turnamen daerah.",
  },
  {
    role: "Venue, Kampus & Sekolah",
    items:
      "Foto tampak depan lokasi/arena, surat keterangan pembina UKM/Ekskul, atau dokumen izin kegiatan non-KTP.",
  },
  {
    role: "Event Organizer (EO)",
    items:
      "Portofolio poster/hasil turnamen sebelumnya, profil organisasi resmi, atau surat rekomendasi mitra venue.",
  },
];

function formatSubmissionTimestamp(iso?: string | null): string {
  if (!iso) return "Baru saja";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Baru saja";
  return `${parsed.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })} WIB`;
}

function resolveLiveStatusKey(
  rawProfileStatus: string | null | undefined,
  hasActivePendingRequest: boolean
): LiveVerificationKey {
  if (rawProfileStatus === "verified") return "verified";
  if (rawProfileStatus === "suspended") return "suspended";
  if (
    rawProfileStatus === "submitted" ||
    rawProfileStatus === "under_review" ||
    hasActivePendingRequest
  ) {
    return "pending";
  }
  if (rawProfileStatus === "revision_requested") return "revision_requested";
  if (rawProfileStatus === "rejected") return "rejected";
  return "unverified";
}

async function submitVerificationFormAction(formData: FormData) {
  "use server";

  const profileId = String(formData.get("profileId") || "");
  const regionId = String(formData.get("regionId") || "reg-pdg");
  const evidenceTitle = String(formData.get("evidenceTitle") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  const file = formData.get("file") as File | null;

  if (!profileId) {
    redirect("/me/verification?status=error&msg=Profil+tidak+valid.");
  }

  // Kunci awal sebelum mengunggah berkas ke storage agar tidak terjadi berkas yatim saat tab basi
  const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");
  if (!isPlaceholder) {
    const admin = createAdminClient();
    const [profCheck, pendingCheck] = await Promise.all([
      admin
        .from("profiles")
        .select("verification_status")
        .eq("id", profileId)
        .maybeSingle(),
      admin
        .from("verification_requests")
        .select("id, status")
        .eq("profile_id", profileId)
        .in("status", ["submitted", "under_review"])
        .limit(1),
    ]);

    const profStatus = profCheck.data?.verification_status;
    if (profStatus === "verified") {
      redirect(
        `/me/verification?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
          "Profil ini sudah terverifikasi Emas. Anda tidak perlu mengajukan verifikasi ulang."
        )}`
      );
    }
    if (
      profStatus === "submitted" ||
      profStatus === "under_review" ||
      (Array.isArray(pendingCheck.data) && pendingCheck.data.length > 0)
    ) {
      redirect(
        `/me/verification?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
          "Pengajuan verifikasi untuk profil ini sedang ditinjau Admin. Mohon tunggu hasil keputusan terlebih dahulu."
        )}`
      );
    }
  }

  if (!file || file.size === 0) {
    redirect(
      `/me/verification?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
        "Silakan pilih berkas bukti (JPG, PNG, WebP, atau PDF maks. 10 MB)."
      )}`
    );
  }

  const uploadForm = new FormData();
  uploadForm.append("file", file);
  uploadForm.append("profileId", profileId);

  const uploadRes = await uploadEvidenceAction(uploadForm);
  if (!uploadRes.success || !uploadRes.path) {
    redirect(
      `/me/verification?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
        uploadRes.error || "Gagal mengunggah berkas bukti privat."
      )}`
    );
  }

  const verifyRes = await submitVerificationAction(profileId, regionId, notes, [
    {
      name: evidenceTitle || uploadRes.name || file.name,
      path: uploadRes.path,
      url: uploadRes.path,
      size: uploadRes.size || `${Math.max(1, Math.round(file.size / 1024))} KB`,
    },
  ]);

  if (!verifyRes.success) {
    redirect(
      `/me/verification?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
        verifyRes.error || "Gagal mengajukan permohonan verifikasi."
      )}`
    );
  }

  redirect(`/me/verification?profile=${encodeURIComponent(profileId)}&status=submitted`);
}

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string; status?: string; msg?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/verification");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length === 0) {
    redirect("/onboarding");
  }

  const active =
    (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];

  const managedIds = managed.map((m) => m.id);
  const admin = createAdminClient();
  const [allProfilesRes, allRequestsRes, eco] = await Promise.all([
    admin
      .from("profiles")
      .select("id, verified_badge_no, verified_at, verification_status, region_id")
      .in("id", managedIds),
    admin
      .from("verification_requests")
      .select("id, profile_id, status, submitted_at, decided_at, notes, created_at")
      .in("profile_id", managedIds)
      .order("created_at", { ascending: false }),
    getUserEcosystem(active.id).catch(() => ({
      incomingPending: [],
      outgoingPending: [],
      active: [],
      history: [],
    })),
  ]);

  const profileRowMap = new Map<string, any>();
  for (const row of allProfilesRes.data || []) {
    if (row?.id) profileRowMap.set(row.id, row);
  }

  const activePendingReqMap = new Map<string, any>();
  const latestReqMap = new Map<string, any>();
  for (const req of allRequestsRes.data || []) {
    if (!req?.profile_id) continue;
    if (!latestReqMap.has(req.profile_id)) {
      latestReqMap.set(req.profile_id, req);
    }
    if (
      (req.status === "submitted" || req.status === "under_review") &&
      !activePendingReqMap.has(req.profile_id)
    ) {
      activePendingReqMap.set(req.profile_id, req);
    }
  }

  const managedWithLiveStatus = managed.map((mp) => {
    const dbRow = profileRowMap.get(mp.id);
    const activePendingReq = activePendingReqMap.get(mp.id) || null;
    const rawStatus = dbRow?.verification_status || mp.verificationStatus || "unverified";
    const liveKey = resolveLiveStatusKey(rawStatus, Boolean(activePendingReq));
    const gamePill =
      mp.entityType === "venue"
        ? null
        : mp.mainGameShort ||
          (mp.entityType === "team" ? mp.divisionLabel || mp.mainGameName : mp.mainGameName);
    return {
      ...mp,
      liveStatusKey: liveKey,
      rawStatus,
      activePendingReq,
      gamePill,
    };
  });

  const activeEnriched =
    managedWithLiveStatus.find((m) => m.id === active.id) || managedWithLiveStatus[0];
  const activeDbRow = profileRowMap.get(active.id) || null;
  const activePendingReq = activeEnriched.activePendingReq;
  const latestReq = latestReqMap.get(active.id) || null;
  const badgeNo = activeDbRow?.verified_badge_no || null;

  const isVerified = activeEnriched.liveStatusKey === "verified";
  const isSuspended = activeEnriched.liveStatusKey === "suspended";
  const isPending = activeEnriched.liveStatusKey === "pending";
  const isRevision = activeEnriched.liveStatusKey === "revision_requested";
  const isRejected = activeEnriched.liveStatusKey === "rejected";
  const hasRelations = eco.active.length > 0;
  const isDirectOwner = active.accountId === authData.user.id;

  const otherUnverifiedProfiles = managedWithLiveStatus.filter(
    (mp) =>
      mp.id !== active.id &&
      (mp.liveStatusKey === "unverified" ||
        mp.liveStatusKey === "revision_requested" ||
        mp.liveStatusKey === "rejected")
  );

  const activeGameDivisionLabel =
    active.entityType === "venue"
      ? null
      : active.mainGameName || active.mainGameShort || active.divisionLabel || null;

  const timelineSteps = [
    { num: "01", label: "Kartu Terbit", done: true, active: false },
    {
      num: "02",
      label: "Unggah Bukti Non-KTP",
      done: isPending || isVerified,
      active: !isPending && !isVerified && !isSuspended,
    },
    { num: "03", label: "Telaah Pengurus", done: isVerified, active: isPending },
    { num: "04", label: "Segel Emas Aktif", done: isVerified, active: false },
  ];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={true}
        isVerified={isVerified}
        hasRelations={hasRelations}
        activeProfileId={active.id}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN STATUS & TIMELINE MASTHEAD               */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-6">
            {managedWithLiveStatus.length > 1 && (
              <div className="pb-5 border-b border-white/10 flex flex-col gap-2.5">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A8ABB6]">
                  Pilih Profil / Divisi yang Ingin Diverifikasi ({managedWithLiveStatus.length})
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {managedWithLiveStatus.map((mp) => {
                    const isCurrent = mp.id === active.id;
                    const statusMeta = LIVE_STATUS_META[mp.liveStatusKey];
                    const entityBadgeTone =
                      ENTITY_BADGE_CLASSES[mp.entityType] ||
                      "bg-white/10 text-[#F7F6F2] border-white/20";

                    return (
                      <Link
                        key={mp.id}
                        href={`/me/verification?profile=${mp.id}`}
                        className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs inline-flex items-center gap-2 transition-colors ${
                          isCurrent
                            ? "bg-[#161923] border-[#D91147] text-[#F7F6F2] ring-1 ring-[#D91147]/40"
                            : "bg-[#11131A]/70 border-white/14 text-[#A8ABB6] hover:text-white hover:border-white/30"
                        }`}
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold uppercase ${entityBadgeTone}`}
                        >
                          {ENTITY_LABELS[mp.entityType] || mp.entityType}
                        </span>
                        <span className="font-bold text-[#F7F6F2] max-w-[160px] truncate">
                          {mp.displayName}
                        </span>
                        {mp.gamePill && (
                          <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[10px] font-bold uppercase text-[#F7F6F2]">
                            {mp.gamePill}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 pl-1 border-l border-white/12">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dot}`}
                            aria-hidden="true"
                          />
                          <span className={`font-mono text-[10px] font-bold ${statusMeta.textClass}`}>
                            {statusMeta.label}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  Tahap 02 / Verifikasi 1 Pintu Independen
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1">
                  Lencana &amp; Verifikasi Profil
                </h1>
                <p className="text-sm text-[#A8ABB6] mt-1.5 max-w-2xl leading-relaxed">
                  Verifikasi resmi membuka Segel Emas pada kartu Marawa Monolith, membuka kenaikan
                  tier Elite 24K Gold dan Legend, serta mengaktifkan turnamen ber-rating ESBR.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                <Link
                  href={`/me/card?profile=${active.id}`}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-white/22 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <span>Kartu Marawa</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href={`/${active.entityType}/${active.slug}`}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#14161D] border border-white/16 hover:border-white/40 text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <span>Lihat Profil Publik</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* 4-Stage Hairline Verification Timeline */}
            <ol className="grid grid-cols-2 lg:grid-cols-4 border-t border-white/12 pt-5 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              {timelineSteps.map((st) => (
                <li key={st.num} className="py-2 sm:py-0 sm:px-4 first:sm:pl-0 last:sm:pr-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-sm font-mono text-[11px] font-bold inline-flex items-center justify-center ${
                        st.done
                          ? "bg-[#2BB673]/20 text-[#34D399]"
                          : st.active
                          ? "bg-[#D91147] text-white"
                          : "bg-white/10 text-[#A8ABB6]"
                      }`}
                    >
                      {st.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : st.num}
                    </span>
                    <span
                      className={`text-xs font-bold uppercase tracking-wide ${
                        st.done
                          ? "text-[#34D399]"
                          : st.active
                          ? "text-[#F7F6F2]"
                          : "text-[#A8ABB6]"
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE SUBMISSION & STANDARDS WORKSPACE   */}
        {/* =============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left 7 Columns: Status Ledger & Strict Anti-Spam Workspace */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {sp.status === "submitted" && (
                <div
                  role="status"
                  className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs text-[#116B42] flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold">
                    Berkas bukti untuk <strong>{active.displayName}</strong> berhasil diunggah ke
                    penyimpanan privat dan masuk ke antrean telaah pengurus ESPORT SUMBAR.
                  </span>
                </div>
              )}

              {sp.status === "error" && sp.msg && (
                <div
                  role="alert"
                  className="p-4 border-l-4 border-[#D92D20] bg-[#FAF9F5] text-xs text-[#B42318] flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold">{sp.msg}</span>
                </div>
              )}

              {/* Target Profile Identity Header Bar */}
              <div className="pb-5 border-b border-[#111216]/16 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#111216] text-[#F7F6F2] font-mono text-[10px] font-bold uppercase">
                      {ENTITY_LABELS[active.entityType] || active.entityType}
                    </span>
                    {activeEnriched.gamePill && (
                      <span className="px-2 py-0.5 rounded bg-[#D91147]/12 text-[#B80D3B] border border-[#D91147]/30 font-mono text-[10px] font-bold uppercase">
                        {activeEnriched.gamePill}
                      </span>
                    )}
                    <span className="font-mono text-[11px] font-bold text-[#4E5260]">
                      {active.esportId || "ESPORT ID"}
                    </span>
                  </div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216]">
                    {active.displayName}
                  </h2>
                </div>
                <span
                  className={`px-3 py-1 rounded-sm font-mono text-xs font-bold uppercase ${
                    isVerified
                      ? "bg-[#111216] text-[#D8A93A]"
                      : isPending
                      ? "bg-[#8A6208]/15 text-[#8A6208]"
                      : isRevision || isRejected || isSuspended
                      ? "bg-[#D92D20]/15 text-[#B42318]"
                      : "bg-[#111216]/10 text-[#4E5260]"
                  }`}
                >
                  {isVerified
                    ? "Terverifikasi Emas"
                    : isPending
                    ? "Sedang Ditinjau Admin"
                    : isRevision
                    ? "Perlu Perbaikan Berkas"
                    : isRejected
                    ? "Ditolak (Ajukan Ulang)"
                    : isSuspended
                    ? "Ditangguhkan"
                    : "Belum Terverifikasi"}
                </span>
              </div>

              {/* Conditional Workspace Body (STRICT ANTI-SPAM FORM LOCK) */}
              {isVerified ? (
                <div className="p-6 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex flex-col gap-4">
                  <div className="flex items-center gap-2 text-sm font-heading font-black uppercase text-[#8A6208]">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Status: Terverifikasi Emas</span>
                  </div>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Profil <strong className="text-[#111216]">{active.displayName}</strong> telah
                    lulus verifikasi 1 pintu resmi ESPORT SUMBAR. Lencana Emas sudah aktif di kartu
                    dan halaman publik Anda, sehingga Anda tidak perlu mengajukan verifikasi ulang.
                  </p>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#111216]/12 text-xs">
                    <div>
                      <dt className="font-mono text-[10px] uppercase text-[#4E5260]">ESPORT ID</dt>
                      <dd className="font-mono font-bold text-[#111216] mt-0.5">
                        {active.esportId || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                        Nomor Lencana Resmi
                      </dt>
                      <dd className="font-mono font-bold text-[#8A6208] mt-0.5">
                        {badgeNo || "Aktif Terverifikasi"}
                      </dd>
                    </div>
                  </dl>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href={`/me/card?profile=${active.id}`}
                      className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
                    >
                      <span>Lihat Kartu Marawa</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={`/${active.entityType}/${active.slug}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#111216]/25 text-xs font-bold text-[#111216] hover:bg-[#111216] hover:text-[#FAF9F5] inline-flex items-center gap-2 transition-colors"
                    >
                      <span>Lihat Profil Publik</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={`/me/ecosystem?profile=${active.id}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#111216]/20 text-xs font-bold text-[#4E5260] hover:text-[#111216] inline-flex items-center gap-2 transition-colors"
                    >
                      <span>Pusat Ekosistem</span>
                    </Link>
                  </div>
                </div>
              ) : isPending ? (
                <div className="p-6 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex flex-col gap-4">
                  <div className="flex items-center gap-2.5 text-sm font-heading font-black uppercase text-[#8A6208]">
                    <Clock className="w-5 h-5 shrink-0" />
                    <span>Pengajuan Sedang Ditinjau Admin</span>
                  </div>

                  <p className="text-sm text-[#111216] font-medium leading-relaxed">
                    Pengajuan verifikasi untuk profil ini sudah diterima dan terkunci untuk mencegah
                    duplikasi. Anda tidak perlu mengirim ulang.
                  </p>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#111216]/12 text-xs">
                    <div>
                      <dt className="font-mono text-[10px] uppercase text-[#4E5260]">Nama Profil</dt>
                      <dd className="font-bold text-[#111216] mt-0.5">{active.displayName}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                        Jenis Entitas
                      </dt>
                      <dd className="font-bold text-[#111216] mt-0.5">
                        {ENTITY_LABELS[active.entityType] || active.entityType}
                      </dd>
                    </div>
                    {activeGameDivisionLabel && (
                      <div>
                        <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                          Divisi Game
                        </dt>
                        <dd className="font-bold text-[#111216] mt-0.5">
                          {activeGameDivisionLabel}
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt className="font-mono text-[10px] uppercase text-[#4E5260]">ESPORT ID</dt>
                      <dd className="font-mono font-bold text-[#111216] mt-0.5">
                        {active.esportId || "-"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                        Waktu Pengajuan Diterima
                      </dt>
                      <dd className="font-mono font-bold text-[#8A6208] mt-0.5">
                        {formatSubmissionTimestamp(
                          activePendingReq?.submitted_at ||
                            activePendingReq?.created_at ||
                            latestReq?.submitted_at
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href={`/me/card?profile=${active.id}`}
                      className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#111216] hover:bg-[#D91147] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <span>Kembali ke Kartu Profil</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={`/${active.entityType}/${active.slug}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#111216]/25 text-xs font-bold text-[#111216] hover:bg-[#111216] hover:text-[#FAF9F5] inline-flex items-center gap-2 transition-colors"
                    >
                      <span>Lihat Profil Publik</span>
                    </Link>
                  </div>

                  {otherUnverifiedProfiles.length > 0 && (
                    <div className="pt-4 mt-1 border-t border-[#111216]/14 flex flex-col gap-2.5">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5260]">
                        Profil / Divisi Lain Milik Anda yang Belum Diverifikasi:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {otherUnverifiedProfiles.map((other) => (
                          <Link
                            key={other.id}
                            href={`/me/verification?profile=${other.id}`}
                            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#F3F0E8] hover:bg-[#111216] hover:text-[#FAF9F5] border border-[#111216]/20 text-xs font-bold text-[#111216] inline-flex items-center gap-2 transition-colors"
                          >
                            <span>{other.displayName}</span>
                            {other.gamePill && (
                              <span className="font-mono text-[10px] text-[#B80D3B] uppercase">
                                [{other.gamePill}]
                              </span>
                            )}
                            <span className="font-mono text-[10px] opacity-75 uppercase">
                              {ENTITY_LABELS[other.entityType] || other.entityType}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : isSuspended ? (
                <div className="p-6 border-l-4 border-[#D92D20] bg-[#FAF9F5] flex flex-col gap-2">
                  <div className="text-sm font-heading font-black uppercase text-[#B42318]">
                    Status Profil Ditangguhkan
                  </div>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Hubungi tim pengurus di{" "}
                    <a
                      href={BRAND_CONTACT.emailHref}
                      className="text-[#111216] font-bold underline"
                    >
                      {BRAND_CONTACT.email}
                    </a>{" "}
                    atau WhatsApp{" "}
                    <a
                      href={BRAND_CONTACT.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#111216] font-bold underline"
                    >
                      {BRAND_CONTACT.whatsappDisplay}
                    </a>{" "}
                    untuk peninjauan ulang status profil Anda.
                  </p>
                </div>
              ) : (
                <>
                  {(isRevision || isRejected) && latestReq?.notes && (
                    <div className="p-4 border-l-4 border-[#D92D20] bg-[#FAF9F5] text-xs text-[#4E5260] flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#B42318] block">
                          Catatan Telaah Admin Sebelumnya
                        </strong>
                        <p className="mt-0.5 leading-relaxed text-[#111216]">{latestReq.notes}</p>
                      </div>
                    </div>
                  )}

                  {!isDirectOwner ? (
                    <div className="p-5 border-l-4 border-[#8A6208] bg-[#FAF9F5] text-xs text-[#4E5260] leading-relaxed">
                      <strong className="text-[#111216] block mb-1">
                        Akses Co-Manager Terdeteksi
                      </strong>
                      Pengajuan berkas verifikasi hanya dapat dikirim oleh akun{" "}
                      <strong className="text-[#111216]">Pemilik Utama</strong> profil ini.
                    </div>
                  ) : (
                    <form
                      key={active.id}
                      action={submitVerificationFormAction}
                      className="flex flex-col gap-5"
                    >
                      <input type="hidden" name="profileId" value={active.id} />
                      <input
                        type="hidden"
                        name="regionId"
                        value={activeDbRow?.region_id || active.regionId || "reg-pdg"}
                      />

                      <div>
                        <label
                          htmlFor="evidenceTitle"
                          className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                        >
                          Judul Berkas Bukti <span className="text-[#B80D3B]">*</span>
                        </label>
                        <input
                          id="evidenceTitle"
                          name="evidenceTitle"
                          type="text"
                          required
                          maxLength={120}
                          placeholder="Contoh: Tangkapan Layar Profil MLBB (IGN & User ID)"
                          className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] placeholder:text-[#666A78] outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="evidenceFile"
                          className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                        >
                          Unggah Berkas Bukti Privat (JPG, PNG, WebP, atau PDF maks. 10 MB){" "}
                          <span className="text-[#B80D3B]">*</span>
                        </label>
                        <input
                          id="evidenceFile"
                          name="file"
                          type="file"
                          required
                          accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                          className="w-full p-3.5 rounded-lg bg-[#FAF9F5] border border-dashed border-[#111216]/30 text-xs text-[#111216] file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-[#111216] file:text-[#FAF9F5] hover:file:bg-[#D91147] file:cursor-pointer cursor-pointer"
                        />
                        <p className="text-[11px] text-[#4E5260] mt-1.5 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-[#8A6208] shrink-0" />
                          <span>
                            Jangan unggah KTP atau NIK. Berkas disimpan di bucket privat dan hanya
                            diakses verifikator resmi.
                          </span>
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="evidenceNotes"
                          className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                        >
                          Catatan Tambahan untuk Verifikator
                        </label>
                        <textarea
                          id="evidenceNotes"
                          name="notes"
                          rows={3}
                          maxLength={800}
                          placeholder="Tuliskan ID in-game, tautan tim/komunitas, atau keterangan pendukung..."
                          className="w-full p-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] placeholder:text-[#666A78] outline-none resize-none"
                        />
                      </div>

                      <div className="pt-3 border-t border-[#111216]/14 flex flex-wrap items-center justify-between gap-3">
                        <Link
                          href="/verification-standard"
                          className="text-xs font-bold text-[#4E5260] hover:text-[#111216] underline"
                        >
                          Baca Standar Verifikasi Lengkap
                        </Link>
                        <VerificationSubmitButton
                          label={
                            isRevision ? "Kirim Perbaikan Berkas" : "Kirim Berkas Verifikasi"
                          }
                        />
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>

            {/* Right 5 Columns: Non-KTP Evidence Guide & UU PDP Manifesto */}
            <aside className="lg:col-span-5 lg:border-l lg:border-[#111216]/14 lg:pl-8 flex flex-col gap-6">
              <div>
                <div className="flex items-center gap-2 text-[#111216]">
                  <FileCheck2 className="w-4 h-4 text-[#B80D3B]" />
                  <h3 className="font-heading text-xl font-black uppercase">
                    Bukti Non-KTP yang Diterima
                  </h3>
                </div>
                <p className="text-xs text-[#4E5260] mt-1 leading-relaxed">
                  ESPORT SUMBAR tidak pernah meminta KTP, NIK, atau Kartu Keluarga. Gunakan bukti
                  aktivitas esport berikut:
                </p>

                <dl className="mt-4 border-t border-[#111216]/14 divide-y divide-[#111216]/12">
                  {ACCEPTED_EVIDENCE_GUIDE.map((g) => (
                    <div key={g.role} className="py-3.5">
                      <dt className="text-xs font-bold uppercase tracking-wide text-[#111216]">
                        {g.role}
                      </dt>
                      <dd className="text-xs text-[#4E5260] mt-1 leading-relaxed">{g.items}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="pt-4 border-t border-[#111216]/14">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#8A6208] block mb-1.5">
                  Manfaat Segel Emas
                </span>
                <ul className="text-xs text-[#4E5260] space-y-2 leading-relaxed">
                  <li>
                    1. Membuka batas atas kartu dari Contender Silver ke Elite 24K Gold dan Legend.
                  </li>
                  <li>2. Memenuhi syarat turnamen resmi ber-rating ESBR di Sumatera Barat.</li>
                  <li>
                    3. Khusus EO terverifikasi: dapat menyelenggarakan turnamen Rated Tier 1-4.
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
