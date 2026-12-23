import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  Lock,
  Save,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getUserEcosystem } from "@/lib/services/relations";
import { updatePrivacySettingsAction } from "@/app/actions/profile";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export const metadata: Metadata = {
  title: "Kontrol Privasi Data (UU PDP)",
  description:
    "Atur visibilitas kontak, lokasi domisili, tanggal lahir, dan indeks pencarian sesuai UU PDP No. 27/2022 di ESPORT SUMBAR.",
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

async function savePrivacyFormAction(formData: FormData) {
  "use server";

  const profileId = String(formData.get("profileId") || "");
  if (!profileId) {
    redirect("/me/privacy?status=error&msg=Profil+tidak+ditemukan.");
  }

  const hideContact = formData.get("hideContact") === "on";
  const hideExactLocation = formData.get("hideExactLocation") === "on";
  const hideBirthDate = formData.get("hideBirthDate") === "on";
  const showStats = formData.get("showStats") === "on";
  const allowSearchIndexing = formData.get("allowSearchIndexing") === "on";

  const res = await updatePrivacySettingsAction(profileId, {
    email: !hideContact,
    phone: !hideContact,
    contact: !hideContact,
    birthDate: !hideBirthDate,
    stats: showStats,
    hide_contact: hideContact,
    hide_exact_location: hideExactLocation,
    allow_search_indexing: allowSearchIndexing,
  });

  if (!res.success) {
    redirect(
      `/me/privacy?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
        res.error || "Gagal menyimpan pengaturan privasi."
      )}`
    );
  }

  redirect(`/me/privacy?profile=${encodeURIComponent(profileId)}&status=saved`);
}

export default async function MyPrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string; status?: string; msg?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/privacy");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length === 0) {
    redirect("/onboarding");
  }

  const active =
    (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];

  const admin = createAdminClient();
  const [profRes, eco] = await Promise.all([
    admin
      .from("profiles")
      .select("visibility_jsonb, attributes")
      .eq("id", active.id)
      .maybeSingle(),
    getUserEcosystem(active.id).catch(() => ({
      incomingPending: [],
      outgoingPending: [],
      active: [],
      history: [],
    })),
  ]);

  const vis = ((profRes.data?.visibility_jsonb as Record<string, boolean>) || {});
  const attrs = ((profRes.data?.attributes as Record<string, any>) || {});

  // UU PDP Safe Defaults: sensitive fields hidden unless explicitly enabled
  const hideContact = attrs.hide_contact ?? !(vis.email || vis.phone || vis.contact);
  const hideExactLocation = attrs.hide_exact_location ?? true;
  const hideBirthDate = vis.birthDate === undefined ? true : !vis.birthDate;
  const showStats = vis.stats === undefined ? true : Boolean(vis.stats);
  const allowSearchIndexing = attrs.allow_search_indexing ?? true;

  const isVerified = active.verificationStatus === "verified";
  const hasRelations = eco.active.length > 0;

  const privacyControls = [
    {
      name: "hideContact",
      label: "Lindungi Kontak Pribadi (Disarankan Aktif)",
      desc: "Sembunyikan alamat email dan nomor WhatsApp dari pengunjung publik. Hanya admin verifikator yang dapat melihatnya saat telaah.",
      defaultChecked: Boolean(hideContact),
    },
    {
      name: "hideExactLocation",
      label: "Privasi Lokasi Domisili Spesifik",
      desc: "Hanya tampilkan Kota atau Kabupaten (mis. Kota Padang), sembunyikan alamat jalan atau detail kecamatan.",
      defaultChecked: Boolean(hideExactLocation),
    },
    {
      name: "hideBirthDate",
      label: "Sembunyikan Tanggal Lahir Spesifik",
      desc: "Publik hanya melihat kategori divisi usia (Junior atau Senior) tanpa menampilkan tanggal lahir penuh.",
      defaultChecked: Boolean(hideBirthDate),
    },
    {
      name: "showStats",
      label: "Tampilkan Statistik Pertandingan & Rating OVR",
      desc: "Menampilkan riwayat turnamen resmi, ESBR Points, dan lencana prestasi di halaman profil publik.",
      defaultChecked: Boolean(showStats),
    },
    {
      name: "allowSearchIndexing",
      label: "Tampil di Direktori Jelajah Publik",
      desc: "Izinkan kartu profil Anda muncul pada pencarian direktori 8 entitas dan peta wilayah ESPORT SUMBAR.",
      defaultChecked: Boolean(allowSearchIndexing),
    },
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
        {/* BAND 1: ARENA OBSIDIAN MASTHEAD                                 */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-5">
            {managed.length > 1 && (
              <div className="pb-4 border-b border-white/10 flex flex-wrap items-center gap-2">
                {managed.map((mp) => {
                  const gamePill =
                    mp.entityType === "venue"
                      ? null
                      : mp.mainGameShort ||
                        (mp.entityType === "team"
                          ? mp.divisionLabel || mp.mainGameName
                          : mp.mainGameName);
                  const dotClass =
                    mp.verificationStatus === "verified"
                      ? "bg-[#D8A93A]"
                      : mp.verificationStatus === "submitted" ||
                        mp.verificationStatus === "under_review"
                      ? "bg-[#E59A2D]"
                      : mp.verificationStatus === "revision_requested" ||
                        mp.verificationStatus === "rejected" ||
                        mp.verificationStatus === "suspended"
                      ? "bg-[#FF6B63]"
                      : "bg-[#6B7280]";
                  return (
                    <Link
                      key={mp.id}
                      href={`/me/privacy?profile=${mp.id}`}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                        mp.id === active.id
                          ? "bg-[#13151C] border-[#D91147] text-[#F7F6F2]"
                          : "border-white/14 text-[#A8ABB6] hover:text-white"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{mp.displayName}</span>
                      {gamePill && (
                        <span className="px-1.5 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/45 font-mono text-[10px] font-bold text-[#FF8CA8] uppercase">
                          {gamePill}
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-[#D8A93A] uppercase">
                        {ENTITY_LABELS[mp.entityType] || mp.entityType}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  UU PDP No. 27/2022 / Kendali Subjek Data
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1">
                  Kontrol Privasi &amp; Izin Data
                </h1>
                <p className="text-sm text-[#A8ABB6] mt-1.5 max-w-2xl leading-relaxed">
                  Tentukan data apa saja yang boleh tampil di profil publik untuk{" "}
                  <strong className="text-[#F7F6F2]">{active.displayName}</strong>. Semua pengaturan
                  sensitif menerapkan standar aman secara default.
                </p>
              </div>

              <Link
                href={`/me/card?profile=${active.id}`}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-white/22 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 self-start sm:self-auto transition-colors"
              >
                <span>Kembali ke Kartu</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE PRIVACY MATRIX                     */}
        {/* =============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left 7 Columns: Hairline Control Matrix */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {sp.status === "saved" && (
                <div
                  role="status"
                  className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs text-[#116B42] flex items-center gap-2.5 font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Pengaturan privasi data berhasil disimpan ke basis data.</span>
                </div>
              )}

              {sp.status === "error" && sp.msg && (
                <div
                  role="alert"
                  className="p-4 border-l-4 border-[#D92D20] bg-[#FAF9F5] text-xs text-[#B42318] flex items-center gap-2.5 font-semibold"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{sp.msg}</span>
                </div>
              )}

              <form key={active.id} action={savePrivacyFormAction} className="flex flex-col gap-6">
                <input type="hidden" name="profileId" value={active.id} />

                <div className="border-y border-[#111216]/16 divide-y divide-[#111216]/14">
                  {privacyControls.map((ctrl) => (
                    <label
                      key={ctrl.name}
                      className="py-5 flex items-start justify-between gap-5 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#111216] block">
                          {ctrl.label}
                        </span>
                        <span className="text-xs text-[#4E5260] mt-1 block leading-relaxed">
                          {ctrl.desc}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        name={ctrl.name}
                        defaultChecked={ctrl.defaultChecked}
                        className="mt-1 w-5 h-5 accent-[#D91147] rounded cursor-pointer shrink-0"
                      />
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <Link
                    href={`/${active.entityType}/${active.slug}`}
                    className="text-xs font-bold text-[#4E5260] hover:text-[#111216] underline"
                  >
                    Tinjau Tampilan Profil Publik
                  </Link>
                  <button
                    type="submit"
                    className="min-h-[46px] px-7 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Pengaturan Privasi</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right 5 Columns: UU PDP Rights Manifesto */}
            <aside className="lg:col-span-5 lg:border-l lg:border-[#111216]/14 lg:pl-8 flex flex-col gap-6">
              <div>
                <div className="flex items-center gap-2 text-[#111216]">
                  <ShieldCheck className="w-4 h-4 text-[#8A6208]" />
                  <h2 className="font-heading text-xl font-black uppercase">
                    Jaminan Privasi Ranah Minang
                  </h2>
                </div>
                <p className="text-xs text-[#4E5260] mt-1.5 leading-relaxed">
                  Arsitektur ESPORT SUMBAR memisahkan data tampilan publik dari berkas privat untuk
                  melindungi seluruh atlet, pelajar, dan pengurus komunitas.
                </p>

                <ul className="mt-4 border-t border-[#111216]/14 divide-y divide-[#111216]/12 text-xs text-[#4E5260]">
                  <li className="py-3">
                    <strong className="text-[#111216] block">Tanpa KTP, NIK, atau KK</strong>
                    Platform menolak dan menghapus otomatis field kependudukan sensitif.
                  </li>
                  <li className="py-3">
                    <strong className="text-[#111216] block">Perlindungan Atlet &lt; 18 Tahun</strong>
                    Wajib persetujuan wali tertulis dan foto publik disetel privat secara default.
                  </li>
                  <li className="py-3">
                    <strong className="text-[#111216] block">Hak Akses &amp; Penghapusan Data</strong>
                    Anda dapat meminta penyesuaian atau penghapusan data melalui{" "}
                    <a
                      href={BRAND_CONTACT.emailHref}
                      className="text-[#B80D3B] font-semibold underline"
                    >
                      {BRAND_CONTACT.email}
                    </a>
                    .
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-[#111216]/14 flex flex-wrap gap-4 text-xs font-bold">
                <Link href="/privacy" className="text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Kebijakan Privasi Lengkap</span>
                </Link>
                <Link href="/terms" className="text-[#4E5260] hover:text-[#111216] underline">
                  Syarat &amp; Ketentuan
                </Link>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
