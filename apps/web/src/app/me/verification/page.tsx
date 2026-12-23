import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  ArrowUpRight,
  FileCheck2,
} from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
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
  organizer: "Event Organizer",
};

const ACCEPTED_EVIDENCE_GUIDE = [
  {
    role: "Atlet & Pelatih",
    items: "Tangkapan layar profil in-game (menampilkan IGN & User ID), kartu pelajar/mahasiswa, atau sertifikat kepelatihan.",
  },
  {
    role: "Tim & Komunitas",
    items: "Daftar pengurus aktif, tangkapan layar grup resmi komunitas/tim, atau dokumentasi partisipasi turnamen daerah.",
  },
  {
    role: "Venue, Kampus & Sekolah",
    items: "Foto tampak depan lokasi/arena, surat keterangan pembina UKM/Ekskul, atau dokumen izin kegiatan non-KTP.",
  },
  {
    role: "Event Organizer (EO)",
    items: "Portofolio poster/hasil turnamen sebelumnya, profil organisasi resmi, atau surat rekomendasi mitra venue.",
  },
];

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

  const admin = createAdminClient();
  const [profileRowRes, latestReqRes, eco] = await Promise.all([
    admin
      .from("profiles")
      .select("verified_badge_no, verified_at, verification_status, region_id")
      .eq("id", active.id)
      .maybeSingle(),
    admin
      .from("verification_requests")
      .select("id, status, submitted_at, decided_at, notes")
      .eq("profile_id", active.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    getUserEcosystem(active.id).catch(() => ({
      incomingPending: [],
      outgoingPending: [],
      active: [],
      history: [],
    })),
  ]);

  const currentStatus =
    profileRowRes.data?.verification_status || active.verificationStatus || "unverified";
  const badgeNo = profileRowRes.data?.verified_badge_no || null;
  const latestReq = latestReqRes.data || null;

  const isVerified = currentStatus === "verified";
  const isPending = currentStatus === "submitted" || currentStatus === "under_review";
  const isRevision = currentStatus === "revision_requested";
  const isSuspended = currentStatus === "suspended";
  const hasRelations = eco.active.length > 0;
  const isDirectOwner = active.accountId === authData.user.id;

  const timelineSteps = [
    { num: "01", label: "Kartu Terbit", done: true, active: false },
    { num: "02", label: "Unggah Bukti Non-KTP", done: isPending || isVerified, active: !isPending && !isVerified },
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
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN STATUS & TIMELINE MASTHEAD               */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-6">
            {managed.length > 1 && (
              <div className="pb-4 border-b border-white/10 flex flex-wrap items-center gap-2">
                {managed.map((mp) => (
                  <Link
                    key={mp.id}
                    href={`/me/verification?profile=${mp.id}`}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                      mp.id === active.id
                        ? "bg-[#13151C] border-[#D91147] text-[#F7F6F2]"
                        : "border-white/14 text-[#A8ABB6] hover:text-white"
                    }`}
                  >
                    <span>{mp.displayName}</span>
                    <span className="font-mono text-[10px] text-[#D8A93A]">
                      {ENTITY_LABELS[mp.entityType] || mp.entityType}
                    </span>
                  </Link>
                ))}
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

              <Link
                href={`/${active.entityType}/${active.slug}`}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-white/22 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 self-start lg:self-auto transition-colors"
              >
                <span>Lihat Profil Publik</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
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
            {/* Left 7 Columns: Status Ledger & Upload Form */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {sp.status === "submitted" && (
                <div
                  role="status"
                  className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs text-[#116B42] flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold">
                    Berkas bukti berhasil diunggah ke penyimpanan privat dan masuk ke antrean telaah
                    pengurus ESPORT SUMBAR.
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

              {/* Current Status Summary Bar */}
              <div className="pb-5 border-b border-[#111216]/16 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5260] block">
                    Profil Aktif ({ENTITY_LABELS[active.entityType] || active.entityType})
                  </span>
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
                      : isRevision || isSuspended
                      ? "bg-[#D92D20]/15 text-[#B42318]"
                      : "bg-[#111216]/10 text-[#4E5260]"
                  }`}
                >
                  {isVerified
                    ? "Terverifikasi Emas"
                    : isPending
                    ? "Dalam Antrean Telaah"
                    : isRevision
                    ? "Perlu Perbaikan Berkas"
                    : isSuspended
                    ? "Ditangguhkan"
                    : "Belum Terverifikasi"}
                </span>
              </div>

              {/* Conditional Workspace Body */}
              {isVerified ? (
                <div className="p-6 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-sm font-heading font-black uppercase text-[#8A6208]">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Identitas Terverifikasi Resmi</span>
                  </div>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Profil <strong className="text-[#111216]">{active.displayName}</strong> telah
                    lulus verifikasi 1 pintu ESPORT SUMBAR. Lencana Emas kini tampil aktif pada
                    kartu dan profil publik Anda.
                  </p>
                  {badgeNo && (
                    <div className="pt-2 font-mono text-xs font-bold text-[#111216]">
                      Nomor Lencana: <span className="text-[#8A6208]">{badgeNo}</span>
                    </div>
                  )}
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href={`/me/card?profile=${active.id}`}
                      className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
                    >
                      <span>Lihat Kartu Terverifikasi</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={`/me/ecosystem?profile=${active.id}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#111216]/25 text-xs font-bold text-[#111216] hover:bg-[#111216] hover:text-[#FAF9F5] inline-flex items-center gap-2 transition-colors"
                    >
                      <span>Lanjut ke Pusat Ekosistem</span>
                    </Link>
                  </div>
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
                  {isPending && (
                    <div className="p-4 border-l-4 border-[#8A6208] bg-[#FAF9F5] text-xs text-[#4E5260] flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#8A6208] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#111216] block">
                          Berkas Sedang dalam Antrean Pemeriksaan
                        </strong>
                        <p className="mt-0.5 leading-relaxed">
                          Permohonan terakhir dikirim{" "}
                          {latestReq?.submitted_at
                            ? new Date(latestReq.submitted_at).toLocaleDateString("id-ID")
                            : "baru saja"}
                          . Anda akan menerima pemberitahuan begitu telaah selesai.
                        </p>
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
                      action={submitVerificationFormAction}
                      className="flex flex-col gap-5"
                    >
                      <input type="hidden" name="profileId" value={active.id} />
                      <input
                        type="hidden"
                        name="regionId"
                        value={profileRowRes.data?.region_id || active.regionId || "reg-pdg"}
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
                        <button
                          type="submit"
                          className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>
                            {isRevision ? "Kirim Perbaikan Berkas" : "Kirim Berkas Verifikasi"}
                          </span>
                        </button>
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
                  <li>1. Membuka batas atas kartu dari Contender Silver ke Elite 24K Gold dan Legend.</li>
                  <li>2. Memenuhi syarat turnamen resmi ber-rating ESBR di Sumatera Barat.</li>
                  <li>3. Khusus EO terverifikasi: dapat menyelenggarakan turnamen Rated Tier 1-4.</li>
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
