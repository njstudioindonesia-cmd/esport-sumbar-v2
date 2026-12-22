import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  Save,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Lock,
} from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getUserEcosystem } from "@/lib/services/relations";
import { updateProfileAction } from "@/app/actions/profile";
import { OFFICIAL_GAMES } from "@/data/games";
import { REGIONS_DETAIL } from "@/data/regions";

export const metadata: Metadata = {
  title: "Edit Profil & Identitas | ESPORT SUMBAR",
  description:
    "Perbarui data tampilan, IGN, peran game, wilayah domisili, dan bio resmi profil ESPORT SUMBAR Anda.",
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

async function saveProfileEditFormAction(formData: FormData) {
  "use server";

  const profileId = String(formData.get("profileId") || "");
  const entityType = String(formData.get("entityType") || "player");
  const displayName = String(formData.get("displayName") || "").trim();
  const ign = String(formData.get("ign") || "").trim();
  const roleName = String(formData.get("roleName") || "").trim();
  const gameName = String(formData.get("gameName") || "").trim();
  const regionCode = String(formData.get("regionCode") || "PDG").trim();
  const avatarUrl = String(formData.get("avatarUrl") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const isLookingForTeam = formData.get("isLookingForTeam") === "on";
  const teamTag = String(formData.get("teamTag") || "").trim().toUpperCase();
  const managerName = String(formData.get("managerName") || "").trim();
  const organizationType = String(formData.get("organizationType") || "").trim();

  if (!profileId || !displayName) {
    redirect(
      `/me/edit?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
        "Nama tampilan profil wajib diisi."
      )}`
    );
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("profiles")
    .select("attributes")
    .eq("id", profileId)
    .maybeSingle();

  const existingAttrs = ((existing?.attributes as Record<string, unknown>) || {});
  const isPersonal = entityType === "player" || entityType === "coach";

  const nextMetadata: Record<string, unknown> = {
    ...existingAttrs,
    region_code: regionCode,
  };

  if (gameName && entityType !== "venue") {
    const matchedGame = OFFICIAL_GAMES.find(
      (g) => g.name === gameName || g.id === gameName
    );
    nextMetadata.primary_game = matchedGame ? matchedGame.name : gameName;
    if (matchedGame) {
      nextMetadata.game_id = matchedGame.id;
    }
    if (entityType === "team") {
      nextMetadata.game_division = matchedGame ? matchedGame.name : gameName;
    }
  }

  if (isPersonal) {
    nextMetadata.is_looking_for_team = isLookingForTeam;
  }
  if (entityType === "team" && teamTag) {
    nextMetadata.team_tag = teamTag.slice(0, 5);
  }
  if (!isPersonal && managerName) {
    nextMetadata.manager_name = managerName;
  }
  if (entityType === "organizer" && organizationType) {
    nextMetadata.organization_type = organizationType;
  }

  const res = await updateProfileAction(profileId, {
    displayName,
    ign: isPersonal ? ign || undefined : undefined,
    bio: bio || undefined,
    roleName: isPersonal ? roleName || undefined : undefined,
    avatarUrl: avatarUrl || undefined,
    metadata: nextMetadata,
  });

  if (!res.success) {
    redirect(
      `/me/edit?profile=${encodeURIComponent(profileId)}&status=error&msg=${encodeURIComponent(
        res.error || "Gagal menyimpan perubahan profil."
      )}`
    );
  }

  const statusFlag = res.reVerifyRequired ? "reverify" : "saved";
  redirect(`/me/edit?profile=${encodeURIComponent(profileId)}&status=${statusFlag}`);
}

export default async function EditMyProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string; status?: string; msg?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/edit");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length === 0) {
    redirect("/onboarding");
  }

  const active =
    (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];

  const admin = createAdminClient();
  const [fullRowRes, eco] = await Promise.all([
    admin.from("profiles").select("*").eq("id", active.id).maybeSingle(),
    getUserEcosystem(active.id).catch(() => ({
      incomingPending: [],
      outgoingPending: [],
      active: [],
      history: [],
    })),
  ]);

  const row = fullRowRes.data;
  const attrs = ((row?.attributes as Record<string, any>) || {});
  const isPersonal = active.entityType === "player" || active.entityType === "coach";
  const isVerified = active.verificationStatus === "verified";
  const hasRelations = eco.active.length > 0;

  const currentRegionCode =
    String(attrs.region_code || "") ||
    REGIONS_DETAIL.find((r) => r.id === (row?.region_id || active.regionId))?.code ||
    "PDG";

  const currentGameName =
    String(attrs.game_division || attrs.primary_game || "") ||
    OFFICIAL_GAMES.find((g) => g.id === (row?.main_game_id || active.mainGameId))?.name ||
    OFFICIAL_GAMES[0].name;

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
        {/* BAND 1: ARENA OBSIDIAN MASTHEAD                                 */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-5">
            {managed.length > 1 && (
              <div className="pb-4 border-b border-white/10 flex flex-wrap items-center gap-2">
                {managed.map((mp) => (
                  <Link
                    key={mp.id}
                    href={`/me/edit?profile=${mp.id}`}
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

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  Pengelolaan Identitas / {ENTITY_LABELS[active.entityType] || active.entityType}
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1">
                  Edit Profil &amp; Kartu
                </h1>
                <p className="text-sm text-[#A8ABB6] mt-1.5 max-w-2xl leading-relaxed">
                  Perbarui informasi tampilan, cabang game, peran, dan bio untuk{" "}
                  <strong className="text-[#F7F6F2]">{active.displayName}</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/me/card?profile=${active.id}`}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-white/22 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <span>Lihat Kartu</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {isVerified && (
              <div className="p-4 border-l-4 border-[#D8A93A] bg-[#13151C] text-xs text-[#A8ABB6] flex items-start gap-3">
                <ShieldAlert className="w-4 h-4 text-[#D8A93A] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-[#F7F6F2]">Profil Terverifikasi Emas:</strong> Mengubah
                  Nama Tampilan atau In-Game Name (IGN) akan otomatis mengalihkan status ke{" "}
                  <strong className="text-[#D8A93A]">peninjauan ulang verifikasi</strong> untuk
                  menjaga keabsahan data kompetisi.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE EDIT FORM                          */}
        {/* =============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
            {sp.status === "saved" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs text-[#116B42] flex items-center gap-2.5 font-semibold"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Perubahan profil berhasil disimpan dan langsung tersinkron ke kartu Anda.</span>
              </div>
            )}

            {sp.status === "reverify" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#8A6208] bg-[#FAF9F5] text-xs text-[#8A6208] flex items-center gap-2.5 font-semibold"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Perubahan identitas kunci tersimpan. Status profil beralih ke peninjauan ulang
                  verifikasi.
                </span>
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

            <form action={saveProfileEditFormAction} className="flex flex-col gap-6">
              <input type="hidden" name="profileId" value={active.id} />
              <input type="hidden" name="entityType" value={active.entityType} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-6 border-b border-[#111216]/14">
                <div>
                  <label
                    htmlFor="edit-display-name"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    {isPersonal ? "Nama Lengkap / Tampilan" : "Nama Resmi Organisasi"}{" "}
                    <span className="text-[#B80D3B]">*</span>
                  </label>
                  <input
                    id="edit-display-name"
                    name="displayName"
                    type="text"
                    required
                    maxLength={100}
                    defaultValue={row?.display_name || active.displayName}
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                {isPersonal ? (
                  <div>
                    <label
                      htmlFor="edit-ign"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      In-Game Name (IGN) / Alias
                    </label>
                    <input
                      id="edit-ign"
                      name="ign"
                      type="text"
                      maxLength={50}
                      defaultValue={row?.ign || active.ign || ""}
                      placeholder="mis. HARIMAU_AIM"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="edit-manager"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Nama Penanggung Jawab
                    </label>
                    <input
                      id="edit-manager"
                      name="managerName"
                      type="text"
                      maxLength={80}
                      defaultValue={String(attrs.manager_name || "")}
                      placeholder="Nama manajer atau koordinator"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                )}

                {active.entityType !== "venue" && (
                  <div>
                    <label
                      htmlFor="edit-game"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      {active.entityType === "team" ? "Divisi Game Utama" : "Cabang Game Utama"}
                    </label>
                    <select
                      id="edit-game"
                      name="gameName"
                      defaultValue={currentGameName}
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none cursor-pointer"
                    >
                      {OFFICIAL_GAMES.map((g) => (
                        <option key={g.id} value={g.name}>
                          {g.name} ({g.shortName})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="edit-region"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    Kota / Kabupaten Domisili (Sumatera Barat)
                  </label>
                  <select
                    id="edit-region"
                    name="regionCode"
                    defaultValue={currentRegionCode}
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none cursor-pointer"
                  >
                    {REGIONS_DETAIL.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                </div>

                {isPersonal && (
                  <div>
                    <label
                      htmlFor="edit-role"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Role / Posisi Spesialis
                    </label>
                    <input
                      id="edit-role"
                      name="roleName"
                      type="text"
                      maxLength={50}
                      defaultValue={row?.role_name || ""}
                      placeholder="Contoh: Midlaner, Roamer, Rusher, Pelatih Strategi"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                )}

                {active.entityType === "team" && (
                  <div>
                    <label
                      htmlFor="edit-team-tag"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Singkatan / Tag Tim (2-5 Huruf)
                    </label>
                    <input
                      id="edit-team-tag"
                      name="teamTag"
                      type="text"
                      maxLength={5}
                      defaultValue={String(attrs.team_tag || "")}
                      placeholder="mis. KNT / MRT"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono uppercase text-[#111216] outline-none"
                    />
                  </div>
                )}

                {active.entityType === "organizer" && (
                  <div>
                    <label
                      htmlFor="edit-org-type"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Jenis Event Organizer
                    </label>
                    <select
                      id="edit-org-type"
                      name="organizationType"
                      defaultValue={String(attrs.organization_type || "Event Organizer Independen")}
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none cursor-pointer"
                    >
                      <option value="Event Organizer Independen">Event Organizer Independen</option>
                      <option value="EO Komunitas / Daerah">EO Komunitas / Daerah</option>
                      <option value="EO Kampus / BEM / UKM">EO Kampus / BEM / UKM</option>
                      <option value="EO Venue / Arena Esport">EO Venue / Arena Esport</option>
                      <option value="Agensi / Brand Turnamen">Agensi / Brand Turnamen</option>
                    </select>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label
                    htmlFor="edit-avatar"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    URL Foto Profil / Logo Resmi
                  </label>
                  <input
                    id="edit-avatar"
                    name="avatarUrl"
                    type="url"
                    defaultValue={row?.avatar_url || active.avatarUrl || ""}
                    placeholder="https://..."
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="edit-bio"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    Bio Singkat (Maks. 300 Karakter)
                  </label>
                  <textarea
                    id="edit-bio"
                    name="bio"
                    rows={3}
                    maxLength={300}
                    defaultValue={row?.bio || ""}
                    placeholder="Tuliskan pengalaman kompetisi, filosofi tim, atau profil singkat..."
                    className="w-full p-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none resize-none"
                  />
                </div>
              </div>

              {isPersonal && (
                <label className="py-4 border-b border-[#111216]/14 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <span className="text-sm font-bold text-[#111216] block">
                      Status Mencari Tim (Looking For Team)
                    </span>
                    <span className="text-xs text-[#4E5260]">
                      Tampilkan status LFT pada profil publik agar manajer tim dapat mengundang
                      Anda ke roster.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    name="isLookingForTeam"
                    defaultChecked={Boolean(attrs.is_looking_for_team)}
                    className="w-5 h-5 accent-[#D91147] rounded cursor-pointer shrink-0"
                  />
                </label>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <Link
                  href={`/me/privacy?profile=${active.id}`}
                  className="text-xs font-bold text-[#4E5260] hover:text-[#111216] inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Kelola Privasi Data (UU PDP)</span>
                </Link>

                <button
                  type="submit"
                  className="min-h-[46px] px-7 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Perubahan Profil</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
