"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  ImagePlus,
  Save,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Lock,
  Loader2,
  Trash2,
  Globe,
  AtSign,
  Video,
  MessageSquare,
  Share2,
  Clock,
  Monitor,
  Trophy,
  Sparkles,
} from "lucide-react";
import { uploadProfileMediaAction } from "@/app/actions/profile-media";
import { updateProfileAction, type ProfileSocialLinksInput } from "@/app/actions/profile";
import { compressImageFileForUpload } from "@/lib/media/client-image";
import { useActiveGames, type GameInfo } from "@/hooks/useActiveGames";
import { REGIONS_DETAIL } from "@/data/regions";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { EsportCard } from "@/components/card/EsportCard";
import { ImageCropperModal } from "@/components/wizard/ImageCropperModal";
import {
  mapVerificationToCard,
  type CardEntityType,
  type CardRarity,
  type UnifiedCardData,
} from "@/types/card";
import {
  ESBR_CONSTANTS,
  getSpecialCardMeta,
  isValidSpecialCardType,
  type SpecialCardType,
} from "@esport-sumbar/domain";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import type { EntityType } from "@/lib/supabase/database.types";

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

export interface ProfileEditStudioInitialData {
  id: string;
  entityType: EntityType;
  slug: string;
  esportId: string;
  displayName: string;
  ign: string;
  bio: string;
  tagline: string;
  roleName: string;
  regionCode: string;
  regionName?: string;
  gameName: string;
  avatarUrl: string;
  coverUrl: string;
  rarityTier?: string;
  specialCardType?: SpecialCardType | null;
  specialCardLabel?: string | null;
  specialCardGrantedAt?: string | null;
  rating?: {
    ovr: number;
    esbrPoints: number;
    peakOvr?: number;
    matchesPlayed?: number;
    wins?: number;
    losses?: number;
    isProvisional?: boolean;
    subStats?: Record<string, number>;
  };
  verificationStatus: string;
  approvalStatus: "approved" | "pending_approval" | "rejected";
  approvalNotes: string;
  isLookingForTeam: boolean;
  teamTag: string;
  managerName: string;
  organizationType: string;
  socialLinks: ProfileSocialLinksInput;
  attributes: Record<string, unknown>;
}

interface ProfileEditStudioProps {
  managedProfiles: ManagedProfileSummary[];
  initialProfile: ProfileEditStudioInitialData;
  initialGames?: GameInfo[];
}

export function ProfileEditStudio({
  managedProfiles,
  initialProfile,
  initialGames,
}: ProfileEditStudioProps) {
  const router = useRouter();
  const { games: activeGames } = useActiveGames(initialGames);
  const isPersonal =
    initialProfile.entityType === "player" || initialProfile.entityType === "coach";
  const isVerified = initialProfile.verificationStatus === "verified";

  // Editable Profile State
  const [displayName, setDisplayName] = useState(initialProfile.displayName);
  const [ign, setIgn] = useState(initialProfile.ign);
  const [tagline, setTagline] = useState(initialProfile.tagline);
  const [bio, setBio] = useState(initialProfile.bio);
  const [roleName, setRoleName] = useState(initialProfile.roleName);
  const [regionCode, setRegionCode] = useState(initialProfile.regionCode);
  const [gameName, setGameName] = useState(initialProfile.gameName);
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl);
  const [coverUrl, setCoverUrl] = useState(initialProfile.coverUrl);
  const [isLookingForTeam, setIsLookingForTeam] = useState(initialProfile.isLookingForTeam);
  const [teamTag, setTeamTag] = useState(initialProfile.teamTag);
  const [managerName, setManagerName] = useState(initialProfile.managerName);
  const [organizationType, setOrganizationType] = useState(initialProfile.organizationType);

  // Social Links State
  const [instagram, setInstagram] = useState(initialProfile.socialLinks.instagram || "");
  const [tiktok, setTiktok] = useState(initialProfile.socialLinks.tiktok || "");
  const [youtube, setYoutube] = useState(initialProfile.socialLinks.youtube || "");
  const [discord, setDiscord] = useState(initialProfile.socialLinks.discord || "");
  const [website, setWebsite] = useState(initialProfile.socialLinks.website || "");

  // Media Upload & Save Feedback States
  const [uploadingKind, setUploadingKind] = useState<"avatar" | "cover" | null>(null);
  const [avatarCropperOpen, setAvatarCropperOpen] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);

  const selectedRegion =
    REGIONS_DETAIL.find((r) => r.code === regionCode) || REGIONS_DETAIL[0];

  const handleCroppedAvatarSuccess = async (uploadedUrl: string) => {
    setAvatarUrl(uploadedUrl);
    setUploadingKind("avatar");
    setMediaNotice(null);
    try {
      // Persist cropped avatar immediately without touching displayName/ign so verified seals never reset
      const res = await updateProfileAction(initialProfile.id, {
        displayName: initialProfile.displayName,
        ign: isPersonal ? initialProfile.ign || undefined : undefined,
        avatarUrl: uploadedUrl,
      });
      if (!res.success) {
        setMediaNotice({
          type: "error",
          text:
            res.error ||
            "Foto berhasil diunggah, klik Simpan Perubahan Profil untuk menyinkronkannya.",
        });
      } else {
        setMediaNotice({
          type: "success",
          text: "Foto profil / logo (4:5) berhasil dipotong, dikompresi WebP, dan langsung aktif di kartu Anda.",
        });
        router.refresh();
      }
    } catch {
      setMediaNotice({
        type: "error",
        text: "Foto terunggah tetapi gagal menyimpan ke profil. Silakan klik Simpan Perubahan Profil.",
      });
    } finally {
      setUploadingKind(null);
    }
  };

  const handleMediaFileChange = async (
    kind: "avatar" | "cover",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const maxInputBytes = 12 * 1024 * 1024; // Accept camera photos up to 12 MB, auto-compress in browser
    if (file.size > maxInputBytes) {
      setMediaNotice({
        type: "error",
        text: "Ukuran berkas awal melebihi 12 MB. Harap pilih gambar dengan ukuran lebih kecil.",
      });
      return;
    }

    setUploadingKind(kind);
    setMediaNotice(null);

    try {
      const preparedFile = await compressImageFileForUpload(file, {
        maxWidth: kind === "cover" ? 1440 : 720,
        maxHeight: kind === "cover" ? 810 : 720,
        quality: 0.82,
        maxInputBytes,
      });

      const formData = new FormData();
      formData.append("file", preparedFile);
      formData.append("profileId", initialProfile.id);
      formData.append("kind", kind);

      const res = await uploadProfileMediaAction(formData);
      if (!res.success || !res.url) {
        setMediaNotice({
          type: "error",
          text: res.error || "Gagal mengunggah gambar.",
        });
      } else {
        if (kind === "cover") {
          setCoverUrl(res.url);
          setMediaNotice({
            type: "success",
            text: "Foto sampul berhasil dikompresi, diunggah, dan langsung aktif di profil Anda.",
          });
        } else {
          setAvatarUrl(res.url);
          setMediaNotice({
            type: "success",
            text: "Foto profil / logo berhasil diperbarui dan tersinkron ke kartu.",
          });
        }
        router.refresh();
      }
    } catch (err: unknown) {
      setMediaNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kendala jaringan saat mengunggah gambar.",
      });
    } finally {
      setUploadingKind(null);
    }
  };

  const handleRemoveCover = async () => {
    setIsSaving(true);
    setMediaNotice(null);
    const res = await updateProfileAction(initialProfile.id, {
      displayName: displayName.trim() || initialProfile.displayName,
      ign: isPersonal ? ign.trim() || undefined : undefined,
      bio: bio.trim() || undefined,
      tagline: tagline.trim(),
      roleName: isPersonal ? roleName.trim() || undefined : undefined,
      coverUrl: "",
    });
    setIsSaving(false);
    if (res.success) {
      setCoverUrl("");
      setMediaNotice({ type: "success", text: "Foto sampul telah dihapus." });
      router.refresh();
    } else {
      setMediaNotice({ type: "error", text: res.error || "Gagal menghapus sampul." });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveNotice(null);

    if (!displayName.trim()) {
      setSaveNotice({ type: "error", text: "Nama tampilan profil wajib diisi." });
      return;
    }

    setIsSaving(true);
    try {
      const nextMetadata: Record<string, unknown> = {
        ...initialProfile.attributes,
        region_code: regionCode,
      };

      if (gameName && initialProfile.entityType !== "venue") {
        const needle = gameName.trim().toLowerCase();
        const matchedGame = activeGames.find(
          (g) =>
            g.name.toLowerCase() === needle ||
            g.id.toLowerCase() === needle ||
            g.slug.toLowerCase() === needle ||
            g.shortName.toLowerCase() === needle
        );
        nextMetadata.primary_game = matchedGame ? matchedGame.name : gameName;
        if (matchedGame) {
          nextMetadata.game_id = matchedGame.id;
        }
        if (initialProfile.entityType === "team") {
          nextMetadata.game_division = matchedGame ? matchedGame.name : gameName;
        }
      }

      if (isPersonal) {
        nextMetadata.is_looking_for_team = isLookingForTeam;
      }
      if (initialProfile.entityType === "team" && teamTag.trim()) {
        nextMetadata.team_tag = teamTag.trim().toUpperCase().slice(0, 5);
      }
      if (!isPersonal) {
        nextMetadata.manager_name = managerName.trim();
      }
      if (initialProfile.entityType === "organizer" && organizationType) {
        nextMetadata.organization_type = organizationType;
      }

      const res = await updateProfileAction(initialProfile.id, {
        displayName: displayName.trim(),
        ign: isPersonal ? ign.trim() || undefined : undefined,
        tagline: tagline.trim(),
        bio: bio.trim(),
        roleName: isPersonal ? roleName.trim() || undefined : undefined,
        avatarUrl: avatarUrl.trim(),
        coverUrl: coverUrl.trim(),
        socialLinks: {
          instagram: instagram.trim(),
          tiktok: tiktok.trim(),
          youtube: youtube.trim(),
          discord: discord.trim(),
          website: website.trim(),
        },
        metadata: nextMetadata,
      });

      if (!res.success) {
        setSaveNotice({
          type: "error",
          text: res.error || "Gagal menyimpan perubahan profil.",
        });
      } else if (res.reVerifyRequired) {
        setSaveNotice({
          type: "warning",
          text:
            res.message ||
            "Perubahan identitas kunci tersimpan. Status profil beralih ke peninjauan ulang verifikasi.",
        });
        router.refresh();
      } else {
        setSaveNotice({
          type: "success",
          text: "Perubahan profil, sampul, dan tautan media sosial berhasil disimpan.",
        });
        router.refresh();
      }
    } catch {
      setSaveNotice({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan profil.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const activeSocialCount = [instagram, tiktok, youtube, discord, website].filter(
    (v) => v.trim().length > 0
  ).length;

  const validSpecialType: SpecialCardType | null = isValidSpecialCardType(
    initialProfile.specialCardType
  )
    ? initialProfile.specialCardType
    : null;
  const activeSpecialMeta = validSpecialType ? getSpecialCardMeta(validSpecialType) : null;
  const cardRarity: CardRarity =
    initialProfile.rarityTier === "legend" ||
    initialProfile.rarityTier === "elite" ||
    initialProfile.rarityTier === "contender"
      ? initialProfile.rarityTier
      : "rookie";

  const selectedGameObj = activeGames.find((g) => {
    const needle = (gameName || "").trim().toLowerCase();
    return (
      g.name.toLowerCase() === needle ||
      g.id.toLowerCase() === needle ||
      g.slug.toLowerCase() === needle ||
      g.shortName.toLowerCase() === needle
    );
  });

  const liveCardData: UnifiedCardData = {
    slug: initialProfile.slug,
    esportId: initialProfile.esportId,
    displayName: displayName.trim() || initialProfile.displayName,
    teamName:
      initialProfile.entityType === "team"
        ? displayName.trim() || initialProfile.displayName
        : undefined,
    teamTag: teamTag.trim() || undefined,
    ign: isPersonal ? ign.trim() || undefined : undefined,
    role: isPersonal ? roleName.trim() || undefined : undefined,
    avatarUrl: avatarUrl || undefined,
    logoUrl:
      initialProfile.entityType === "team" || initialProfile.entityType === "organizer"
        ? avatarUrl || undefined
        : undefined,
    game: initialProfile.entityType === "venue" ? "GAMING ARENA" : gameName || "Esport",
    gameShort:
      initialProfile.entityType === "venue" ? null : selectedGameObj?.shortName || null,
    region: {
      name: selectedRegion?.name || initialProfile.regionName || "Sumatera Barat",
      code: selectedRegion?.code || regionCode || "SB",
    },
    organizer:
      initialProfile.entityType === "organizer"
        ? { organizationType: organizationType || "Event Organizer" }
        : undefined,
    rating: initialProfile.rating || {
      ovr: ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
      esbrPoints: ESBR_CONSTANTS.INITIAL_POINTS,
      isProvisional: true,
    },
    specialCard:
      validSpecialType && activeSpecialMeta
        ? {
            type: validSpecialType,
            label: initialProfile.specialCardLabel || activeSpecialMeta.defaultSubLabel,
            grantedAt: initialProfile.specialCardGrantedAt || null,
          }
        : undefined,
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* ================================================================= */}
      {/* BAND 1: ARENA OBSIDIAN LIVE CINEMATIC HERO STUDIO                 */}
      {/* ================================================================= */}
      <section className="w-full bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-6">
          {/* Multi-Profile Switcher */}
          {managedProfiles.length > 1 && (
            <div className="pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {managedProfiles.map((mp) => {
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
                  const dotTitle =
                    mp.verificationStatus === "verified"
                      ? "Terverifikasi Emas"
                      : mp.verificationStatus === "submitted" ||
                        mp.verificationStatus === "under_review"
                      ? "Sedang Ditinjau Admin"
                      : mp.verificationStatus === "revision_requested"
                      ? "Perlu Revisi"
                      : mp.verificationStatus === "rejected"
                      ? "Ditolak"
                      : mp.verificationStatus === "suspended"
                      ? "Ditangguhkan"
                      : "Belum Terverifikasi";

                  return (
                    <Link
                      key={mp.id}
                      href={`/me/edit?profile=${mp.id}`}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                        mp.id === initialProfile.id
                          ? "bg-[#14161D] border-[#D91147] text-[#F7F6F2]"
                          : "border-white/14 text-[#A8ABB6] hover:text-white"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`}
                        title={dotTitle}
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
              <Link
                href="/onboarding?mode=org"
                className="text-xs font-bold text-[#D8A93A] hover:text-white"
              >
                + Tambah Organisasi
              </Link>
            </div>
          )}

          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Studio Profil &amp; Identitas /{" "}
                {ENTITY_LABELS[initialProfile.entityType] || initialProfile.entityType}
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1">
                Edit Profil, Sampul &amp; Medsos
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/me/card?profile=${initialProfile.id}`}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-white/22 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
              >
                <span>Kartu Saya</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              {initialProfile.approvalStatus === "approved" && (
                <Link
                  href={`/${initialProfile.entityType}/${initialProfile.slug}`}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#14161D] border border-white/14 hover:border-white/35 text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <span>Halaman Publik</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
              {initialProfile.entityType === "venue" && (
                <Link
                  href={`/me/venue?venue=${initialProfile.id}`}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D8A93A] hover:bg-[#E5B84B] text-[#0B0C10] text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Monitor className="w-4 h-4" aria-hidden="true" />
                  <span>Kelola Booking Venue</span>
                </Link>
              )}
              {initialProfile.entityType === "organizer" && (
                <Link
                  href="/me/organizer"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D8A93A] hover:bg-[#E5B84B] text-[#0B0C10] text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  <span>Workspace EO</span>
                </Link>
              )}
            </div>
          </div>

          {/* Approved / Pending Approval / Rejected Notice */}
          {["organizer", "venue", "community", "school", "campus"].includes(
            initialProfile.entityType
          ) &&
            initialProfile.approvalStatus === "approved" && (
              <div className="p-4 border-l-4 border-[#2BB673] bg-[#0F241B] text-xs text-[#E6F7EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong className="text-[#34D399]">
                      Profil Disetujui Admin ESPORT SUMBAR:
                    </strong>{" "}
                    {initialProfile.entityType === "organizer"
                      ? "Profil EO Anda sudah aktif dan siap digunakan untuk membuat event & turnamen baru."
                      : initialProfile.entityType === "venue"
                      ? "Profil Venue Anda sudah aktif di publik. Tambahkan zona PC & tarif untuk membuka booking pelanggan."
                      : "Profil organisasi Anda telah disetujui dan tampil aktif di direktori publik."}
                  </p>
                </div>
                {initialProfile.entityType === "organizer" && (
                  <Link
                    href={`/me/organizer/tournaments/new?org=${initialProfile.id}`}
                    className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buat Turnamen</span>
                  </Link>
                )}
                {initialProfile.entityType === "venue" && (
                  <Link
                    href={`/me/venue?venue=${initialProfile.id}`}
                    className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Atur Zona PC</span>
                  </Link>
                )}
              </div>
            )}

          {initialProfile.approvalStatus === "pending_approval" && (
            <div className="p-4 border-l-4 border-[#D8A93A] bg-[#14161D] text-xs text-[#E5E7EB] flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong className="text-[#D8A93A]">
                  Menunggu Persetujuan Admin ESPORT SUMBAR:
                </strong>{" "}
                Profil organisasi ini sedang dalam antrean peninjauan Admin sebelum tampil di
                direktori publik. Anda sudah dapat melengkapi foto sampul, logo, bio, dan media
                sosial sekarang.
              </p>
            </div>
          )}

          {initialProfile.approvalStatus === "rejected" && (
            <div className="p-4 border-l-4 border-[#D92D20] bg-[#14161D] text-xs text-[#FCA5A5] flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-[#FF6B63] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong className="text-white">Pendaftaran Perlu Perbaikan:</strong>{" "}
                {initialProfile.approvalNotes ||
                  "Mohon lengkapi data profil dan hubungi tim Admin ESPORT SUMBAR untuk peninjauan ulang."}
              </p>
            </div>
          )}

          {/* LIVE CINEMATIC HERO PREVIEW + LIVE ESPORT CARD STAGE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 relative rounded-xl overflow-hidden border border-white/14 bg-[#14161D] flex flex-col">
              {/* Full-Bleed Live Cover Canvas */}
              <div className="relative flex-1 w-full aspect-[16/8] sm:aspect-[16/7] min-h-[240px] bg-[#0E1016] overflow-hidden">
                {coverUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={coverUrl}
                    alt={`Sampul ${displayName || initialProfile.displayName}`}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-[#1C1F29] via-[#11131A] to-[#0B0C10]"
                  />
                )}

                {/* Multi-Stop Editorial Dark Scrim for Guaranteed WCAG AAA Text Contrast */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/70 to-[#0B0C10]/35"
                />

                {/* Top-Right Cover Upload Controls */}
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={uploadingKind !== null}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0B0C10]/85 hover:bg-[#D91147] border border-white/20 text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {uploadingKind === "cover" ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {uploadingKind === "cover"
                        ? "Mengunggah Sampul..."
                        : coverUrl
                        ? "Ganti Foto Sampul (Maks 4 MB)"
                        : "Unggah Foto Sampul (Maks 4 MB)"}
                    </span>
                  </button>

                  {coverUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCover}
                      disabled={isSaving || uploadingKind !== null}
                      aria-label="Hapus foto sampul"
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-[#0B0C10]/85 hover:bg-[#D92D20] border border-white/20 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Hapus</span>
                    </button>
                  )}
                </div>

                {/* Live Preview Label */}
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B0C10]/80 border border-white/15 font-mono text-[10px] font-bold uppercase tracking-widest text-[#D8A93A]">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>Pratinjau Hero Live</span>
                  </span>
                </div>

                {/* Live Overlay Identity Preview */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex items-end gap-4 min-w-0">
                    {/* Live Avatar / Logo Frame */}
                    <div className="relative shrink-0">
                      <div className="w-20 h-24 sm:w-22 sm:h-26 rounded-xl overflow-hidden border-2 border-[#D8A93A]/70 bg-[#0B0C10]">
                        {avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={avatarUrl}
                            alt={displayName || "Avatar"}
                            className={`w-full h-full object-cover ${
                              isPersonal ? "object-top" : "object-center"
                            }`}
                          />
                        ) : (
                          <InitialsAvatar
                            name={displayName || initialProfile.displayName}
                            entityType={initialProfile.entityType}
                            size="full"
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setAvatarCropperOpen(true)}
                        disabled={uploadingKind !== null}
                        aria-label="Potong dan unggah foto profil atau logo"
                        className="absolute -bottom-2 -right-2 w-9 h-9 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white flex items-center justify-center border-2 border-[#0B0C10] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {uploadingKind === "avatar" ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Camera className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {/* Live Text Stack */}
                    <div className="min-w-0 pb-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#D8A93A]">
                        <span>{initialProfile.esportId}</span>
                        <span className="text-white/30">/</span>
                        <span>{selectedRegion.name}</span>
                        {initialProfile.entityType !== "venue" && gameName && (
                          <>
                            <span className="text-white/30">/</span>
                            <span className="text-[#F7F6F2]">{gameName}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#F7F6F2] leading-none mt-1 truncate">
                        {displayName || "Nama Profil Anda"}
                      </h2>
                      {(tagline || ign || roleName) && (
                        <p className="text-xs sm:text-sm text-[#E5E7EB] mt-1 line-clamp-1">
                          {tagline ||
                            [ign ? `@${ign}` : "", roleName].filter(Boolean).join(" / ")}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Explicit Avatar Upload Button (Routes Through Unified 4:5 Cropper) */}
                  <button
                    type="button"
                    onClick={() => setAvatarCropperOpen(true)}
                    disabled={uploadingKind !== null}
                    className="shrink-0 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#14161D] hover:bg-white hover:text-[#0B0C10] border border-white/20 text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {uploadingKind === "avatar" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {uploadingKind === "avatar"
                        ? "Menyimpan Foto..."
                        : "Potong & Unggah Foto Kartu (4:5)"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Hidden Native File Input for Cover Photo */}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleMediaFileChange("cover", e)}
              />
            </div>

            {/* Right 4 Cols: Live Real-Time EsportCard Preview (Including Holographic Special Editions) */}
            <div className="lg:col-span-4 rounded-xl border border-white/14 bg-[#14161D] p-5 flex flex-col items-center justify-center gap-3">
              <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D8A93A]">
                  Pratinjau Kartu Live
                </span>
                {activeSpecialMeta ? (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[9.5px] font-extrabold uppercase border"
                    style={{
                      borderColor: `${activeSpecialMeta.primaryAccent}80`,
                      color: activeSpecialMeta.primaryAccent,
                      backgroundColor: `${activeSpecialMeta.primaryAccent}1A`,
                    }}
                  >
                    <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{activeSpecialMeta.shortLabel}</span>
                  </span>
                ) : (
                  <span className="font-mono text-[10px] uppercase text-[#A8ABB6]">
                    {cardRarity}
                  </span>
                )}
              </div>

              <EsportCard
                type={initialProfile.entityType as CardEntityType}
                rarity={cardRarity}
                verification={mapVerificationToCard(initialProfile.verificationStatus)}
                data={liveCardData}
                size="sm"
                interactive={true}
              />

              <p className="text-[11px] font-mono text-[#A8ABB6] text-center leading-relaxed">
                Foto dipotong rasio 4:5 agar terisi penuh merata di seluruh kartu.
              </p>
            </div>
          </div>

          {/* Unified 4:5 Portrait/Card Cropper Modal */}
          <ImageCropperModal
            isOpen={avatarCropperOpen}
            onClose={() => setAvatarCropperOpen(false)}
            aspectRatioType="avatar"
            entityName={displayName || initialProfile.displayName}
            onUploadSuccess={handleCroppedAvatarSuccess}
          />

          {/* Media Upload Feedback Banner */}
          {mediaNotice && (
            <div
              role={mediaNotice.type === "error" ? "alert" : "status"}
              className={`p-3.5 border-l-4 text-xs font-semibold flex items-center gap-2.5 ${
                mediaNotice.type === "success"
                  ? "border-[#2BB673] bg-[#14161D] text-[#6EE7B7]"
                  : "border-[#D92D20] bg-[#14161D] text-[#FCA5A5]"
              }`}
            >
              {mediaNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{mediaNotice.text}</span>
            </div>
          )}

          {isVerified && (
            <div className="p-4 border-l-4 border-[#D8A93A] bg-[#14161D] text-xs text-[#A8ABB6] flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong className="text-[#F7F6F2]">Profil Terverifikasi Emas:</strong> Mengubah
                Nama Tampilan atau In-Game Name (IGN) akan otomatis mengalihkan status ke{" "}
                <strong className="text-[#D8A93A]">peninjauan ulang verifikasi</strong>. Perubahan
                foto sampul, foto profil, bio, tagline, atau tautan medsos tidak membatalkan Segel
                Emas.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 2: WARM EDITORIAL STONE FORM STUDIO (#F3F0E8)                */}
      {/* ================================================================= */}
      <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
          {saveNotice && (
            <div
              role={saveNotice.type === "error" ? "alert" : "status"}
              className={`p-4 border-l-4 bg-[#FAF9F5] text-xs font-semibold flex items-center gap-2.5 ${
                saveNotice.type === "success"
                  ? "border-[#116B42] text-[#116B42]"
                  : saveNotice.type === "warning"
                  ? "border-[#8A6208] text-[#8A6208]"
                  : "border-[#D92D20] text-[#B42318]"
              }`}
            >
              {saveNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : saveNotice.type === "warning" ? (
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{saveNotice.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-10">
            {/* SECTION 1: IDENTITAS UTAMA */}
            <div>
              <div className="pb-3 border-b-2 border-[#111216] mb-6 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Bagian 01
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216]">
                    Identitas Utama
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#4E5260]">
                  Tersinkron langsung ke Kartu 5:7 &amp; Halaman Publik
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="studio-display-name"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    {isPersonal ? "Nama Lengkap / Tampilan" : "Nama Resmi Organisasi"}{" "}
                    <span className="text-[#B80D3B]">*</span>
                  </label>
                  <input
                    id="studio-display-name"
                    type="text"
                    required
                    maxLength={100}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                {isPersonal ? (
                  <div>
                    <label
                      htmlFor="studio-ign"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      In-Game Name (IGN) / Alias
                    </label>
                    <input
                      id="studio-ign"
                      type="text"
                      maxLength={50}
                      value={ign}
                      onChange={(e) => setIgn(e.target.value)}
                      placeholder="mis. HARIMAU_AIM"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="studio-manager"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Nama Penanggung Jawab / Manajer
                    </label>
                    <input
                      id="studio-manager"
                      type="text"
                      maxLength={80}
                      value={managerName}
                      onChange={(e) => setManagerName(e.target.value)}
                      placeholder="Nama koordinator atau pemilik"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label
                    htmlFor="studio-tagline"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    Tagline Profil (Maks. 120 Karakter)
                  </label>
                  <input
                    id="studio-tagline"
                    type="text"
                    maxLength={120}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Contoh: Midlaner Padang siap scrim kompetitif | Juara Liga Pelajar 2026"
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                {initialProfile.entityType !== "venue" && (
                  <div>
                    <label
                      htmlFor="studio-game"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      {initialProfile.entityType === "team"
                        ? "Divisi Game Utama"
                        : "Cabang Game Utama"}
                    </label>
                    <select
                      id="studio-game"
                      value={gameName}
                      onChange={(e) => setGameName(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none cursor-pointer"
                    >
                      {activeGames.map((g) => (
                        <option key={g.id} value={g.name}>
                          {g.name} ({g.shortName})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="studio-region"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                  >
                    Kota / Kabupaten Domisili (Sumatera Barat)
                  </label>
                  <select
                    id="studio-region"
                    value={regionCode}
                    onChange={(e) => setRegionCode(e.target.value)}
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
                      htmlFor="studio-role"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Role / Posisi Spesialis
                    </label>
                    <input
                      id="studio-role"
                      type="text"
                      maxLength={50}
                      value={roleName}
                      onChange={(e) => setRoleName(e.target.value)}
                      placeholder="Contoh: Midlaner, Roamer, Rusher, Pelatih Strategi"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                )}

                {initialProfile.entityType === "team" && (
                  <div>
                    <label
                      htmlFor="studio-team-tag"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Singkatan / Tag Tim (2-5 Huruf)
                    </label>
                    <input
                      id="studio-team-tag"
                      type="text"
                      maxLength={5}
                      value={teamTag}
                      onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
                      placeholder="mis. KNT / MRT"
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono uppercase text-[#111216] outline-none"
                    />
                  </div>
                )}

                {initialProfile.entityType === "organizer" && (
                  <div>
                    <label
                      htmlFor="studio-org-type"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2"
                    >
                      Jenis Event Organizer
                    </label>
                    <select
                      id="studio-org-type"
                      value={organizationType}
                      onChange={(e) => setOrganizationType(e.target.value)}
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
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="studio-bio"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216]"
                    >
                      Bio Singkat (Maks. 300 Karakter)
                    </label>
                    <span className="font-mono text-[11px] text-[#4E5260] tabular-nums">
                      {bio.length}/300
                    </span>
                  </div>
                  <textarea
                    id="studio-bio"
                    rows={3}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tuliskan pengalaman kompetisi, filosofi tim, spesifikasi unggulan venue, atau profil singkat..."
                    className="w-full p-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none resize-none"
                  />
                </div>
              </div>

              {isPersonal && (
                <label className="mt-5 py-4 border-y border-[#111216]/14 flex items-center justify-between gap-4 cursor-pointer">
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
                    checked={isLookingForTeam}
                    onChange={(e) => setIsLookingForTeam(e.target.checked)}
                    className="w-5 h-5 accent-[#D91147] rounded cursor-pointer shrink-0"
                  />
                </label>
              )}
            </div>

            {/* SECTION 2: TAUTAN MEDIA SOSIAL */}
            <div>
              <div className="pb-3 border-b-2 border-[#111216] mb-6 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Bagian 02
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216]">
                    Tautan Media Sosial
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#4E5260] tabular-nums">
                  {activeSocialCount} Kanal Aktif
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="social-instagram"
                    className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                  >
                    <AtSign className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                    <span>Instagram</span>
                  </label>
                  <input
                    id="social-instagram"
                    type="text"
                    maxLength={120}
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="@esport.sumbar atau https://instagram.com/..."
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="social-tiktok"
                    className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#111216]" aria-hidden="true" />
                    <span>TikTok</span>
                  </label>
                  <input
                    id="social-tiktok"
                    type="text"
                    maxLength={120}
                    value={tiktok}
                    onChange={(e) => setTiktok(e.target.value)}
                    placeholder="@akun_tiktok atau https://tiktok.com/@..."
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="social-youtube"
                    className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                    <span>YouTube</span>
                  </label>
                  <input
                    id="social-youtube"
                    type="text"
                    maxLength={120}
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="@channel atau https://youtube.com/@..."
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="social-discord"
                    className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#4E5260]" aria-hidden="true" />
                    <span>Discord (Username atau Server Invite)</span>
                  </label>
                  <input
                    id="social-discord"
                    type="text"
                    maxLength={120}
                    value={discord}
                    onChange={(e) => setDiscord(e.target.value)}
                    placeholder="username atau https://discord.gg/..."
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="social-website"
                    className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#8A6208]" aria-hidden="true" />
                    <span>Website Resmi / Linktree</span>
                  </label>
                  <input
                    id="social-website"
                    type="url"
                    maxLength={200}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://website-resmi.id"
                    className="w-full min-h-[46px] px-3.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* FOOTER ACTIONS */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#111216]/16">
              <Link
                href={`/me/privacy?profile=${initialProfile.id}`}
                className="text-xs font-bold text-[#4E5260] hover:text-[#111216] inline-flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kelola Privasi Data (UU PDP)</span>
              </Link>

              <button
                type="submit"
                disabled={isSaving || uploadingKind !== null}
                className="min-h-[46px] px-7 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan Perubahan...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>Simpan Perubahan Profil</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
