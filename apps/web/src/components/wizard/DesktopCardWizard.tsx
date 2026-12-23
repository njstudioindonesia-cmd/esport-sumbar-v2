"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gamepad2,
  GraduationCap,
  Users,
  ShieldCheck,
  Eye,
  Lock,
  Check,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Upload,
  AlertCircle,
  Trophy,
  Award,
  ChevronRight,
  Building,
  Landmark,
  Network,
  Copy,
  CreditCard,
  Clock,
  Edit3,
  Monitor,
  FileCheck2,
  RefreshCw,
} from "lucide-react";
import { requiresAdminApproval } from "@/lib/security/hardening";
import { OFFICIAL_GAMES } from "@/data/games";
import { REGIONS_DETAIL } from "@/data/regions";
import { createProfileAction } from "@/app/actions/profile";
import {
  ENTITY_REGISTRY,
  isEntityTypeEnabled,
  calculateCompletenessScore,
  calculateRarityTier,
} from "@/lib/entities";
import type { EntityType, RarityTier } from "@/lib/supabase/database.types";
import { DynamicEntityFields } from "./DynamicEntityFields";
import { ImageCropperModal } from "./ImageCropperModal";
import { EsportCard } from "@/components/card/EsportCard";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { saveWizardDraft, loadWizardDraft, clearWizardDraft } from "@/lib/entities/draft";
import { MarawaTopRule } from "@/components/motion/EditorialMotion";

const ENTITY_CHOICES: {
  type: EntityType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  code: string;
  category: "Pribadi" | "Organisasi";
}[] = [
  { type: "player", label: "Pemain", icon: Gamepad2, code: "PL", category: "Pribadi" },
  { type: "coach", label: "Pelatih", icon: GraduationCap, code: "CO", category: "Pribadi" },
  { type: "team", label: "Tim", icon: Users, code: "TM", category: "Organisasi" },
  { type: "community", label: "Komunitas", icon: Sparkles, code: "CM", category: "Organisasi" },
  { type: "venue", label: "Venue", icon: Building, code: "VN", category: "Organisasi" },
  { type: "campus", label: "Kampus", icon: Landmark, code: "CP", category: "Organisasi" },
  { type: "school", label: "Sekolah", icon: Award, code: "SC", category: "Organisasi" },
  { type: "organizer", label: "Event Organizer", icon: Trophy, code: "EO", category: "Organisasi" },
];

const STEP_LABELS = [
  "Pilih Bidang",
  "Usia / Tahun",
  "Identitas & Atribut",
  "Foto / Logo",
  "Privasi Data",
  "Tinjau & Terbitkan",
];

export function DesktopCardWizard() {
  const searchParams = useSearchParams();
  const isOrgMode = searchParams.get("mode") === "org";
  const requestedType = searchParams.get("type") as EntityType | null;

  const [step, setStep] = useState<number>(1);

  const [entityType, setEntityType] = useState<EntityType>(
    requestedType && ENTITY_CHOICES.some((c) => c.type === requestedType)
      ? requestedType
      : isOrgMode
      ? "team"
      : "player"
  );
  const [birthDate, setBirthDate] = useState<string>("");
  const [guardianName, setGuardianName] = useState<string>("");
  const [guardianContact, setGuardianContact] = useState<string>("");
  const [guardianRelationship, setGuardianRelationship] = useState<string>("Orang Tua Kandung");
  const [guardianConsent, setGuardianConsent] = useState<boolean>(false);

  const [displayName, setDisplayName] = useState<string>("");
  const [regionCode, setRegionCode] = useState<string>("PDG");

  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [coverUrl, setCoverUrl] = useState<string>("");
  const [bio, setBio] = useState<string>("");

  const [attributes, setAttributes] = useState<Record<string, any>>({});

  // Pengaturan Privasi per Field (Default Aman sesuai UU PDP No. 27/2022)
  const [privacy, setPrivacy] = useState<{
    kontak: boolean;
    tglLahir: boolean;
    statistik: boolean;
    fotoPublik: boolean;
  }>({
    kontak: false,
    tglLahir: false,
    statistik: true,
    fotoPublik: true,
  });

  const [previewMode, setPreviewMode] = useState<"owner" | "public">("owner");
  const [cropperOpen, setCropperOpen] = useState<boolean>(false);
  const [cropperType, setCropperType] = useState<"avatar" | "logo" | "cover">("avatar");
  const [showEntityConfirmModal, setShowEntityConfirmModal] = useState<boolean>(false);
  const [showMobilePreview, setShowMobilePreview] = useState<boolean>(false);

  const [isFinishing, setIsFinishing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [issuedResult, setIssuedResult] = useState<{
    profileId: string;
    esportId: string;
    slug: string;
    approvalStatus?: "approved" | "pending_approval";
  } | null>(null);

  const [hasDraftRestored, setHasDraftRestored] = useState<boolean>(false);
  const [isUnder18, setIsUnder18] = useState<boolean>(false);
  const [orgTermsAccepted, setOrgTermsAccepted] = useState<boolean>(false);
  const [eoClauseIdentity, setEoClauseIdentity] = useState<boolean>(false);
  const [eoClauseIntegrity, setEoClauseIntegrity] = useState<boolean>(false);
  const [eoClauseGovernance, setEoClauseGovernance] = useState<boolean>(false);
  const [existingPersonalProfile, setExistingPersonalProfile] = useState<{
    id: string;
    displayName: string;
    entityType: string;
    esportId: string;
  } | null>(null);

  const needsAdminApproval = requiresAdminApproval(entityType);
  const isOrganizerEntity = entityType === "organizer";
  const allEoClausesAccepted = eoClauseIdentity && eoClauseIntegrity && eoClauseGovernance;
  const termsSatisfied = isOrganizerEntity
    ? allEoClausesAccepted
    : !needsAdminApproval || orgTermsAccepted;

  // Pre-flight check: deteksi apakah akun sudah memiliki profil pribadi (Atlet/Pelatih)
  useEffect(() => {
    if (typeof window === "undefined" || typeof fetch !== "function") return;
    let active = true;
    fetch("/api/me/profiles", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json || !Array.isArray(json.profiles)) return;
        const personal = json.profiles.find(
          (p: any) => p.entityType === "player" || p.entityType === "coach"
        );
        if (personal) {
          setExistingPersonalProfile({
            id: personal.id,
            displayName: personal.displayName,
            entityType: personal.entityType,
            esportId: personal.esportId,
          });
          setEntityType((prev) =>
            prev === "player" || prev === "coach"
              ? requestedType &&
                requestedType !== "player" &&
                requestedType !== "coach" &&
                ENTITY_CHOICES.some((c) => c.type === requestedType)
                ? requestedType
                : "team"
              : prev
          );
        }
      })
      .catch(() => {
        // Non-blocking pre-flight check
      });
    return () => {
      active = false;
    };
  }, [requestedType]);

  const [checkingApproval, setCheckingApproval] = useState<boolean>(false);

  const checkLiveIssuedApproval = async () => {
    if (!issuedResult?.profileId) return;
    setCheckingApproval(true);
    try {
      const res = await fetch("/api/me/profiles", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      const matched = Array.isArray(json?.profiles)
        ? json.profiles.find((p: any) => p.id === issuedResult.profileId)
        : null;
      if (matched?.approvalStatus === "approved") {
        setIssuedResult((prev) => (prev ? { ...prev, approvalStatus: "approved" } : prev));
      }
    } catch {
      // Non-blocking
    } finally {
      setCheckingApproval(false);
    }
  };

  useEffect(() => {
    if (!issuedResult || issuedResult.approvalStatus !== "pending_approval") return;
    const onFocus = () => {
      if (document.visibilityState !== "hidden") {
        checkLiveIssuedApproval();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issuedResult?.profileId, issuedResult?.approvalStatus]);

  // Reset persetujuan S&K organisasi setiap ganti entitas dan inisialisasi nilai default EO
  useEffect(() => {
    setOrgTermsAccepted(false);
    setEoClauseIdentity(false);
    setEoClauseIntegrity(false);
    setEoClauseGovernance(false);

    if (entityType === "organizer") {
      setAttributes((prev) => {
        const next = { ...prev };
        let changed = false;
        if (!next.organization_type) {
          next.organization_type = "Event Organizer Independen";
          changed = true;
        }
        if (!next.coverage_area) {
          next.coverage_area = "Se-Sumatera Barat";
          changed = true;
        }
        if (!next.focus_game) {
          next.focus_game = "multi";
          changed = true;
        }
        if (!next.manager_role) {
          next.manager_role = "Founder / Pemilik";
          changed = true;
        }
        if (!next.founded_year) {
          next.founded_year = new Date().getFullYear();
          changed = true;
        }
        return changed ? next : prev;
      });
    }
  }, [entityType]);

  // Kalkulasi usia presisi tahun/bulan/hari (sesuai validasi server profile.ts)
  useEffect(() => {
    if (!birthDate || (entityType !== "player" && entityType !== "coach")) {
      setIsUnder18(false);
      return;
    }
    const birth = new Date(birthDate);
    if (Number.isNaN(birth.getTime())) {
      setIsUnder18(false);
      return;
    }
    const today = new Date();
    let age = today.getUTCFullYear() - birth.getUTCFullYear();
    const monthDiff = today.getUTCMonth() - birth.getUTCMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birth.getUTCDate())) {
      age--;
    }
    const under = age < 18;
    setIsUnder18(under);

    if (under) {
      setPrivacy((prev) => ({ ...prev, fotoPublik: false }));
    }
  }, [birthDate, entityType]);

  useEffect(() => {
    if (isOrgMode) {
      if (requestedType && ENTITY_CHOICES.some((c) => c.type === requestedType)) {
        setEntityType(requestedType);
      } else {
        setEntityType("team");
      }
      return;
    }
    const draft = loadWizardDraft();
    if (draft && draft.displayName) {
      setEntityType((draft.entityType as EntityType) || "player");
      if (draft.birthDate) setBirthDate(draft.birthDate);
      if (draft.guardianName) setGuardianName(draft.guardianName);
      if (draft.guardianContact) setGuardianContact(draft.guardianContact);
      if (draft.guardianConsent !== undefined) setGuardianConsent(draft.guardianConsent);
      if (draft.displayName) setDisplayName(draft.displayName);
      if (draft.regionCode) setRegionCode(draft.regionCode);
      if (draft.avatarUrl) setAvatarUrl(draft.avatarUrl);
      if (draft.coverUrl) setCoverUrl(draft.coverUrl);
      if (draft.bio) setBio(draft.bio);
      if (draft.attributes) setAttributes(draft.attributes);
      if (draft.privacy) setPrivacy(draft.privacy);
      if (draft.step) setStep(Math.min(draft.step, 6));
      setHasDraftRestored(true);
    }
  }, [isOrgMode, requestedType]);

  useEffect(() => {
    if (step < 6 && !issuedResult) {
      saveWizardDraft({
        step,
        entityType,
        birthDate,
        guardianName,
        guardianContact,
        guardianRelationship,
        guardianConsent,
        displayName,
        regionCode,
        avatarUrl,
        coverUrl,
        bio,
        attributes,
        privacy,
      });
    }
  }, [
    step,
    entityType,
    birthDate,
    guardianName,
    guardianContact,
    guardianRelationship,
    guardianConsent,
    displayName,
    regionCode,
    avatarUrl,
    coverUrl,
    bio,
    attributes,
    privacy,
    issuedResult,
  ]);

  const selectedRegion = useMemo(() => {
    return REGIONS_DETAIL.find((r) => r.code === regionCode) || REGIONS_DETAIL[0];
  }, [regionCode]);

  const activeGame = useMemo(() => {
    if (entityType === "organizer") {
      const focusVal = String(attributes.focus_game || "multi").trim();
      if (!focusVal || focusVal.toLowerCase() === "multi") {
        return {
          id: "",
          slug: "multi",
          name: "Multi-Game (Semua Cabang)",
          shortName: "MULTI",
        };
      }
      const foundFocus = OFFICIAL_GAMES.find(
        (g) =>
          g.id === focusVal ||
          g.slug === focusVal ||
          g.name.toLowerCase() === focusVal.toLowerCase() ||
          g.shortName.toLowerCase() === focusVal.toLowerCase()
      );
      if (foundFocus) return foundFocus;
    }

    const explicitId = attributes.game_id || attributes.main_game_id;
    if (explicitId) {
      const found = OFFICIAL_GAMES.find((g) => g.id === explicitId || g.slug === explicitId);
      if (found) return found;
    }

    if (attributes.game_division) {
      const div = String(attributes.game_division).trim().toLowerCase();
      const found = OFFICIAL_GAMES.find(
        (g) =>
          g.name.toLowerCase() === div ||
          g.id.toLowerCase() === div ||
          g.slug.toLowerCase() === div ||
          g.shortName.toLowerCase() === div
      );
      if (found) return found;
    }

    if (attributes.primary_game) {
      const pGame = String(attributes.primary_game).trim().toLowerCase();
      const found = OFFICIAL_GAMES.find(
        (g) =>
          g.name.toLowerCase() === pGame ||
          g.id.toLowerCase() === pGame ||
          g.slug.toLowerCase() === pGame ||
          g.shortName.toLowerCase() === pGame
      );
      if (found) return found;
    }

    if (Array.isArray(attributes.game_focus) && attributes.game_focus.length > 0) {
      const fId = String(attributes.game_focus[0]).trim().toLowerCase();
      const found = OFFICIAL_GAMES.find(
        (g) =>
          g.id.toLowerCase() === fId ||
          g.slug.toLowerCase() === fId ||
          g.name.toLowerCase() === fId ||
          g.shortName.toLowerCase() === fId
      );
      if (found) return found;
    }

    if (Array.isArray(attributes.coached_games) && attributes.coached_games.length > 0) {
      const cId = String(attributes.coached_games[0]).trim().toLowerCase();
      const found = OFFICIAL_GAMES.find(
        (g) =>
          g.id.toLowerCase() === cId ||
          g.slug.toLowerCase() === cId ||
          g.name.toLowerCase() === cId ||
          g.shortName.toLowerCase() === cId
      );
      if (found) return found;
    }

    if (Array.isArray(attributes.game_specialization) && attributes.game_specialization.length > 0) {
      const specId = attributes.game_specialization[0];
      const found = OFFICIAL_GAMES.find((g) => g.id === specId || g.slug === specId);
      if (found) return found;
    }

    return OFFICIAL_GAMES.find((g) => g.id === "game-mlbb" || g.slug === "mlbb") || OFFICIAL_GAMES[0];
  }, [
    entityType,
    attributes.focus_game,
    attributes.game_id,
    attributes.main_game_id,
    attributes.game_division,
    attributes.primary_game,
    attributes.game_focus,
    attributes.coached_games,
    attributes.game_specialization,
  ]);

  const completenessScore = useMemo(() => {
    return calculateCompletenessScore(
      entityType,
      {
        display_name: displayName,
        region_id: selectedRegion.id,
        avatar_url: avatarUrl || undefined,
        bio: bio || undefined,
        main_game_id: activeGame.id,
      },
      attributes
    );
  }, [entityType, displayName, selectedRegion.id, avatarUrl, bio, activeGame.id, attributes]);

  const rarityTier: RarityTier = useMemo(() => {
    return calculateRarityTier({
      completenessScore,
      confirmedRelationsCount: 0,
      validatedAchievementsCount: 0,
    });
  }, [completenessScore]);

  const handleFinalSubmit = async () => {
    if (isOrganizerEntity && !allEoClausesAccepted) {
      setErrorMessage(
        "Anda wajib membaca seluruh 6 pasal Syarat & Ketentuan EO ESPORT SUMBAR serta mencentang ketiga pernyataan persetujuan sebelum mengajukan pendaftaran."
      );
      return;
    }
    if (!isOrganizerEntity && needsAdminApproval && !orgTermsAccepted) {
      setErrorMessage(
        "Anda wajib membaca dan mencentang persetujuan Syarat & Ketentuan Organisasi, Instansi, atau Venue."
      );
      return;
    }

    setIsFinishing(true);
    setErrorMessage(null);

    try {
      const resolvedMainGameIdForSubmit =
        isOrganizerEntity && !activeGame.id ? undefined : activeGame.id;

      const submitMetadata: Record<string, any> = {
        ...attributes,
        cover_url: coverUrl || undefined,
      };

      if (isOrganizerEntity) {
        submitMetadata.organization_type =
          attributes.organization_type || "Event Organizer Independen";
        submitMetadata.coverage_area = attributes.coverage_area || "Se-Sumatera Barat";
        submitMetadata.focus_game = attributes.focus_game || "multi";
        submitMetadata.manager_role = attributes.manager_role || "Founder / Pemilik";
        submitMetadata.founded_year = Number(attributes.founded_year) || new Date().getFullYear();
        if (activeGame.id) {
          submitMetadata.game_id = activeGame.id;
        } else {
          delete submitMetadata.game_id;
        }
      } else {
        submitMetadata.game_id = activeGame.id;
        submitMetadata.game_division = attributes.game_division || activeGame.name;
        submitMetadata.primary_game = attributes.primary_game || activeGame.name;
        submitMetadata.game_focus =
          entityType === "community"
            ? attributes.game_focus || [activeGame.id]
            : attributes.game_focus;
        submitMetadata.coached_games =
          entityType === "campus" || entityType === "school"
            ? attributes.coached_games || [activeGame.id]
            : attributes.coached_games;
      }

      const result = await createProfileAction({
        entityType,
        displayName: displayName.trim(),
        ign: attributes.ign?.trim() || undefined,
        regionId: selectedRegion.id,
        regionCode: selectedRegion.code,
        mainGameId: resolvedMainGameIdForSubmit,
        roleName: attributes.role || undefined,
        avatarUrl: avatarUrl || (entityType === "venue" ? coverUrl || undefined : undefined),
        coverUrl: coverUrl || undefined,
        birthDate: entityType === "player" || entityType === "coach" ? birthDate : undefined,
        bio: bio.trim() || undefined,
        termsAccepted: termsSatisfied,
        eoClausesAccepted: isOrganizerEntity ? allEoClausesAccepted : undefined,
        guardianConsent:
          isUnder18 && guardianConsent
            ? {
                guardianName: guardianName.trim(),
                guardianContact: guardianContact.trim(),
                guardianRelationship,
              }
            : undefined,
        metadata: submitMetadata,
        visibility: {
          contact: privacy.kontak,
          birthDate:
            entityType === "player" || entityType === "coach" ? privacy.tglLahir : false,
          stats: privacy.statistik,
          photo: privacy.fotoPublik,
        },
      });

      if (!result.success || !result.profileId) {
        throw new Error(result.error || "Gagal menerbitkan profil.");
      }

      clearWizardDraft();

      setIssuedResult({
        profileId: result.profileId,
        esportId: result.esportId || "ESB-PDG-PL-100234",
        slug: result.slug || "profil-baru",
        approvalStatus:
          result.approvalStatus || (needsAdminApproval ? "pending_approval" : "approved"),
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan sistem saat membuat profil.";
      setErrorMessage(msg);
      setIsFinishing(false);
    }
  };

  const handleNext = () => {
    setErrorMessage(null);

    if (step === 1) {
      if (!isEntityTypeEnabled(entityType)) {
        setErrorMessage("Bidang ini belum dibuka untuk pendaftaran publik (Segera hadir).");
        return;
      }
      if (existingPersonalProfile && (entityType === "player" || entityType === "coach")) {
        setErrorMessage(
          "Akun Anda sudah memiliki profil pribadi. Silakan pilih entitas organisasi (Tim, Event Organizer, Komunitas, Venue, Kampus, atau Sekolah)."
        );
        return;
      }
      setShowEntityConfirmModal(true);
      return;
    }

    if (step === 2 && (entityType === "player" || entityType === "coach")) {
      if (isUnder18) {
        if (!guardianName.trim() || !guardianContact.trim()) {
          setErrorMessage("Nama dan kontak wali wajib diisi untuk pendaftar di bawah 18 tahun.");
          return;
        }
        if (!guardianConsent) {
          setErrorMessage("Persetujuan tertulis orang tua/wali wajib dicentang.");
          return;
        }
      }
    }

    if (step === 2 && entityType === "organizer") {
      const fy = Number(attributes.founded_year);
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(fy) || fy < 1990 || fy > currentYear) {
        setErrorMessage(`Tahun berdiri Event Organizer harus antara 1990 hingga ${currentYear}.`);
        return;
      }
    }

    if (step === 3 && !displayName.trim()) {
      setErrorMessage("Nama tampilan wajib diisi.");
      return;
    }

    if (step === 3 && entityType === "organizer") {
      if (displayName.trim().length < 3) {
        setErrorMessage("Nama Event Organizer wajib diisi minimal 3 karakter.");
        return;
      }
      if (!attributes.organization_type) {
        setErrorMessage("Status legalitas atau jenis Event Organizer wajib dipilih.");
        return;
      }
      if (!attributes.coverage_area) {
        setErrorMessage("Cakupan wilayah penyelenggaraan event wajib dipilih.");
        return;
      }
      if (!attributes.focus_game) {
        setErrorMessage("Divisi game utama Event Organizer wajib dipilih.");
        return;
      }
      const picName = String(attributes.manager_name || "").trim();
      if (picName.length < 3) {
        setErrorMessage("Nama lengkap penanggung jawab (PIC) wajib diisi minimal 3 karakter.");
        return;
      }
      const picRole = String(attributes.manager_role || "").trim();
      if (picRole.length < 2) {
        setErrorMessage("Jabatan penanggung jawab wajib dipilih.");
        return;
      }
      const rawWa = String(attributes.official_contact || "").replace(/[\s-]/g, "");
      if (!/^(08|\+?628)\d{7,13}$/.test(rawWa)) {
        setErrorMessage(
          "Nomor WhatsApp aktif panitia resmi tidak valid. Gunakan format 08... atau +628..."
        );
        return;
      }
      const rawEmail = String(attributes.official_email || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        setErrorMessage("Alamat email resmi EO atau panitia wajib diisi dengan format yang valid.");
        return;
      }
      const rawAddress = String(attributes.secretariat_address || "").trim();
      if (rawAddress.length < 10) {
        setErrorMessage(
          "Alamat sekretariat atau basis operasional wajib diisi lengkap minimal 10 karakter."
        );
        return;
      }
      const rawPortfolio = String(attributes.portfolio_url || "").trim();
      const validPortfolio =
        rawPortfolio.length >= 4 &&
        (/^@[a-zA-Z0-9._-]{2,60}$/.test(rawPortfolio) ||
          /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/\S*)?$/.test(rawPortfolio));
      if (!validPortfolio) {
        setErrorMessage(
          "Tautan portofolio atau media sosial resmi EO tidak valid (contoh: https://instagram.com/eo_anda atau @eo_anda)."
        );
        return;
      }
      const rawExp = String(attributes.experience_summary || "").trim();
      if (rawExp.length < 20) {
        setErrorMessage(
          "Ringkasan rekam jejak atau rencana penyelenggaraan event wajib diisi minimal 20 karakter."
        );
        return;
      }
    }

    if (step === 6 && !termsSatisfied) {
      setErrorMessage(
        isOrganizerEntity
          ? "Centang seluruh 3 pernyataan persetujuan 6 pasal Syarat & Ketentuan Resmi Event Organizer terlebih dahulu."
          : "Centang persetujuan Syarat & Ketentuan Organisasi, Instansi, atau Venue terlebih dahulu."
      );
      return;
    }

    if (step < 6) {
      setStep((prev) => prev + 1);
    } else {
      handleFinalSubmit();
    }
  };

  const handleBack = () => {
    setErrorMessage(null);
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (cropperOpen) return;
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleNext();
      } else if (e.key === "Escape" && step > 1 && !issuedResult) {
        e.preventDefault();
        handleBack();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    step,
    cropperOpen,
    issuedResult,
    entityType,
    isUnder18,
    guardianConsent,
    displayName,
    orgTermsAccepted,
    eoClauseIdentity,
    eoClauseIntegrity,
    eoClauseGovernance,
    attributes,
    needsAdminApproval,
    existingPersonalProfile,
  ]);

  const getEntityCropperType = (): "avatar" | "logo" | "cover" => {
    if (entityType === "player" || entityType === "coach") return "avatar";
    if (entityType === "venue") return "cover";
    return "logo";
  };

  const entityDef = ENTITY_REGISTRY[entityType];

  const visibleEntityChoices = useMemo(() => {
    if (isOrgMode) {
      return ENTITY_CHOICES.filter((c) => c.type !== "player" && c.type !== "coach");
    }
    return ENTITY_CHOICES;
  }, [isOrgMode]);

  const cardPreviewData = {
    slug: issuedResult?.slug || "pratinjau",
    esportId: issuedResult?.esportId || `ESB-${selectedRegion.code}-${entityDef.code}-DRAFT`,
    displayName: displayName || entityDef.label,
    teamName: entityType === "team" ? displayName || "Nama Tim" : undefined,
    ign: attributes.ign || undefined,
    region: {
      name: selectedRegion.name,
      code: selectedRegion.code,
    },
    game:
      entityType === "venue"
        ? attributes.venue_type || "Arena"
        : entityType === "organizer" && !activeGame.id
        ? "Multi-Game"
        : activeGame.name,
    role: attributes.role || undefined,
    avatarUrl:
      (avatarUrl || (entityType === "venue" ? coverUrl : "")) &&
      (previewMode === "owner" || !isUnder18 || privacy.fotoPublik)
        ? avatarUrl || (entityType === "venue" ? coverUrl : "")
        : undefined,
    venue:
      entityType === "venue"
        ? {
            venueType: attributes.venue_type || "Gaming Arena",
            capacityUnits: Number(attributes.capacity_units || 0),
          }
        : undefined,
    campus:
      entityType === "campus"
        ? {
            campusName: attributes.campus_name || displayName,
            clubName: attributes.esport_club_name || displayName,
          }
        : undefined,
    school:
      entityType === "school"
        ? {
            schoolName: attributes.school_name || displayName,
            educationLevel: attributes.education_level || "SMA",
          }
        : undefined,
    organizer:
      entityType === "organizer"
        ? {
            organizationType: attributes.organization_type || "Event Organizer",
            totalEvents: 0,
            ratedEvents: 0,
            totalParticipants: 0,
          }
        : undefined,
  };

  const handleCopyEsportId = () => {
    if (!issuedResult?.esportId) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(issuedResult.esportId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#0B0C10] grid grid-cols-1 lg:grid-cols-12">
      {/* =================================================================== */}
      {/* LEFT COLUMN (7/12): WARM EDITORIAL STONE FORM (#F3F0E8)             */}
      {/* =================================================================== */}
      <section className="lg:col-span-7 bg-[#F3F0E8] text-[#111216] flex flex-col min-h-screen">
        {/* Top Crimson Progress Rail */}
        <div className="sticky top-0 w-full h-[3px] bg-[#111216]/12 z-50">
          <motion.div
            className="h-full bg-[#D91147]"
            initial={{ width: "16.6%" }}
            animate={{ width: `${(step / 6) * 100}%` }}
            transition={{ ease: "easeInOut", duration: 0.3 }}
          />
        </div>

        {/* Clean Architectural Top Bar */}
        <header className="w-full border-b border-[#111216]/14 bg-[#F3F0E8] px-5 sm:px-8 lg:px-10 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {step > 1 && !issuedResult ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-lg border border-[#111216]/18 bg-[#FAF9F5] hover:border-[#111216] text-xs font-bold text-[#111216] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembali</span>
              </button>
            ) : (
              <Link
                href={isOrgMode ? "/me/ecosystem" : "/"}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4E5260] hover:text-[#111216] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isOrgMode ? "Pusat Ekosistem" : "Beranda"}</span>
              </Link>
            )}

            <div className="h-4 w-px bg-[#111216]/16" aria-hidden="true" />

            <span className="font-mono text-xs font-bold text-[#111216] truncate">
              0{step}/06 <span className="text-[#4E5260] font-normal">/ {STEP_LABELS[step - 1]}</span>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {hasDraftRestored && !issuedResult && (
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#8A6208]">
                <span className="hidden sm:inline">Draf Dipulihkan</span>
                <button
                  type="button"
                  onClick={() => {
                    clearWizardDraft();
                    setHasDraftRestored(false);
                    window.location.reload();
                  }}
                  className="underline font-bold text-[#B80D3B] cursor-pointer"
                  title="Hapus draf dan mulai dari awal"
                >
                  Reset
                </button>
              </div>
            )}
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5260]">
              ESPORT SUMBAR
            </span>
          </div>
        </header>

        {/* Numbered Step Rail */}
        <div className="px-5 sm:px-8 lg:px-10 py-3 border-b border-[#111216]/10 bg-[#EAE6DC]/60 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 sm:gap-4 min-w-max">
            {STEP_LABELS.map((label, idx) => {
              const sNum = idx + 1;
              const isActive = sNum === step;
              const isDone = sNum < step || Boolean(issuedResult);
              return (
                <div
                  key={label}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${
                    isActive
                      ? "text-[#111216] font-bold"
                      : isDone
                      ? "text-[#116B42] font-semibold"
                      : "text-[#4E5260]"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-sm inline-flex items-center justify-center text-[10px] font-bold ${
                      isDone
                        ? "bg-[#116B42] text-white"
                        : isActive
                        ? "bg-[#D91147] text-white"
                        : "bg-[#111216]/10 text-[#4E5260]"
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : `0${sNum}`}
                  </span>
                  <span className="hidden sm:inline">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Form Canvas */}
        <div className="flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 lg:px-10 py-7 sm:py-9 flex flex-col">
          {/* Mobile Live Card Preview Toggle Drawer (Hidden on lg+) */}
          <div className="block lg:hidden mb-6">
            <button
              type="button"
              onClick={() => setShowMobilePreview(!showMobilePreview)}
              className="w-full min-h-[46px] px-4 py-3 rounded-lg bg-[#0B0C10] text-[#F7F6F2] flex items-center justify-between text-xs font-bold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                <span>Pratinjau Kartu Live ({completenessScore}%)</span>
              </span>
              <span className="font-mono text-[11px] text-[#D8A93A]">
                {showMobilePreview ? "Tutup" : "Lihat Kartu"}
              </span>
            </button>
            {showMobilePreview && (
              <div className="mt-2 py-6 px-4 rounded-lg bg-[#0B0C10] flex flex-col items-center">
                <EsportCard
                  type={entityType as any}
                  rarity={rarityTier}
                  verification="unverified"
                  data={cardPreviewData}
                  size="mobile"
                  interactive={true}
                />
              </div>
            )}
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-6 p-4 border-l-4 border-[#D92D20] bg-[#FAF9F5] flex items-start gap-2.5 text-xs text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {/* Step Content */}
          <div className="flex-1">
            <AnimatePresence mode="wait">
              {/* ========================================================= */}
              {/* STEP 1: PILIH BIDANG ENTITAS (8 ENTITAS)                  */}
              {/* ========================================================= */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col"
                >
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Langkah 01 / Klasifikasi Peran
                  </span>
                  <h1 className="text-3xl sm:text-4xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                    {isOrgMode ? "Daftarkan Profil Organisasi" : "Pilih Bidang Entitas"}
                  </h1>
                  <p className="text-sm text-[#4E5260] mt-2 mb-7 leading-relaxed">
                    {isOrgMode
                      ? "Buat profil organisasi (Tim, Komunitas, Venue, Kampus, Sekolah, atau Event Organizer) untuk dikelola melalui akun Anda."
                      : "Satu akun dapat memiliki 1 profil pribadi (Atlet/Pelatih) sekaligus mengelola profil organisasi."}
                  </p>

                  {existingPersonalProfile && (
                    <div className="mb-6 p-4 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-[#111216]">
                          Profil Pribadi Sudah Dimiliki ({existingPersonalProfile.displayName})
                        </p>
                        <p className="text-[#4E5260] mt-0.5 leading-relaxed">
                          Anda sudah memiliki kartu pribadi. Lanjutkan dengan memilih peran
                          organisasi (Tim, Event Organizer, Komunitas, Venue, Kampus, atau Sekolah)
                          atau kelola kartu pribadi Anda.
                        </p>
                      </div>
                      <Link
                        href={`/me/card?profile=${existingPersonalProfile.id}`}
                        className="shrink-0 min-h-[38px] px-3.5 py-2 rounded-lg bg-[#111216] text-[#FAF9F5] font-bold inline-flex items-center gap-1.5 hover:bg-[#D91147] transition-colors"
                      >
                        <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Buka Kartu Saya</span>
                      </Link>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {visibleEntityChoices.map((entity) => {
                      const isPersonalChoice =
                        entity.type === "player" || entity.type === "coach";
                      const isAlreadyOwnedPersonal = Boolean(
                        existingPersonalProfile && isPersonalChoice
                      );
                      const isEnabled =
                        isEntityTypeEnabled(entity.type) && !isAlreadyOwnedPersonal;
                      const isSelected = entityType === entity.type && isEnabled;
                      const Icon = entity.icon;

                      return (
                        <button
                          key={entity.type}
                          type="button"
                          onClick={() => {
                            if (isEnabled) {
                              setEntityType(entity.type);
                            }
                          }}
                          disabled={!isEnabled}
                          className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between min-h-[116px] ${
                            !isEnabled
                              ? "bg-[#EAE6DC]/60 border-[#111216]/12 opacity-65 cursor-not-allowed"
                              : isSelected
                              ? "bg-[#111216] border-[#D91147] border-2 text-[#FAF9F5] cursor-pointer"
                              : "bg-[#FAF9F5] border-[#111216]/16 text-[#111216] hover:border-[#111216] cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span
                              className={`w-8 h-8 rounded-md flex items-center justify-center ${
                                isSelected
                                  ? "bg-[#D91147] text-white"
                                  : "bg-[#F3F0E8] text-[#111216]"
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            {isAlreadyOwnedPersonal ? (
                              <span className="text-[10px] font-mono font-bold uppercase text-[#8A6208]">
                                Sudah Dimiliki
                              </span>
                            ) : isSelected ? (
                              <span className="w-5 h-5 rounded-full bg-[#D91147] flex items-center justify-center text-white">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono font-bold text-[#4E5260]">
                                {entity.code}
                              </span>
                            )}
                          </div>

                          <div>
                            <div
                              className={`text-[10px] font-mono uppercase tracking-wider ${
                                isSelected ? "text-[#D8A93A]" : "text-[#4E5260]"
                              }`}
                            >
                              {entity.category}
                            </div>
                            <div className="text-base font-heading font-black uppercase tracking-wide leading-tight mt-0.5">
                              {entity.label}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* ========================================================= */}
              {/* STEP 2: TANGGAL LAHIR & PERLINDUNGAN ANAK / TAHUN BERDIRI */}
              {/* ========================================================= */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col"
                >
                  {entityType === "player" || entityType === "coach" ? (
                    <>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                        Langkah 02 / Verifikasi Divisi Usia
                      </span>
                      <h2 className="text-3xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                        Tanggal Lahir
                      </h2>
                      <p className="text-sm text-[#4E5260] mt-2 mb-6 leading-relaxed">
                        Diperlukan untuk pembagian divisi usia kompetisi (Senior / Junior) dan
                        perlindungan data pribadi sesuai UU PDP.
                      </p>

                      <div className="pb-6 border-b border-[#111216]/14 mb-6">
                        <label
                          htmlFor="wizard-birthdate"
                          className="block text-xs font-mono font-bold uppercase tracking-wider text-[#4E5260] mb-2"
                        >
                          Pilih Tanggal Lahir {entityType === "coach" ? "Pelatih" : "Atlet"}
                        </label>
                        <input
                          id="wizard-birthdate"
                          type="date"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="w-full h-12 bg-[#FAF9F5] border border-[#111216]/20 rounded-lg px-4 text-sm font-mono text-[#111216] outline-none focus:border-[#D91147] cursor-pointer"
                        />
                      </div>

                      {isUnder18 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="p-5 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex flex-col gap-4"
                        >
                          <div className="flex items-center gap-2 text-xs font-heading font-black uppercase tracking-wide text-[#8A6208]">
                            <ShieldCheck className="w-4 h-4 shrink-0" />
                            <span>Persetujuan Orang Tua / Wali (Usia &lt; 18 Tahun)</span>
                          </div>
                          <p className="text-xs text-[#4E5260] leading-relaxed">
                            Untuk perlindungan data pribadi pendaftar di bawah usia 18 tahun,
                            pendaftaran atlet wajib menyertakan izin tertulis wali. Foto profil akan
                            disembunyikan secara default pada direktori publik.
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div>
                              <label className="block text-[11px] font-mono font-bold text-[#4E5260] mb-1.5">
                                Nama Orang Tua / Wali <span className="text-[#B80D3B]">*</span>
                              </label>
                              <input
                                type="text"
                                value={guardianName}
                                onChange={(e) => setGuardianName(e.target.value)}
                                placeholder="Nama lengkap wali"
                                className="w-full h-11 bg-white border border-[#111216]/20 rounded-lg px-3.5 text-xs text-[#111216] outline-none focus:border-[#D91147]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-mono font-bold text-[#4E5260] mb-1.5">
                                Nomor Telepon / WhatsApp <span className="text-[#B80D3B]">*</span>
                              </label>
                              <input
                                type="text"
                                value={guardianContact}
                                onChange={(e) => setGuardianContact(e.target.value)}
                                placeholder="0812xxxxxxxx"
                                className="w-full h-11 bg-white border border-[#111216]/20 rounded-lg px-3.5 text-xs font-mono text-[#111216] outline-none focus:border-[#D91147]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-mono font-bold text-[#4E5260] mb-1.5">
                              Hubungan dengan Pendaftar
                            </label>
                            <select
                              value={guardianRelationship}
                              onChange={(e) => setGuardianRelationship(e.target.value)}
                              className="w-full h-11 bg-white border border-[#111216]/20 rounded-lg px-3.5 text-xs text-[#111216] outline-none focus:border-[#D91147] cursor-pointer"
                            >
                              <option value="Orang Tua Kandung">Orang Tua Kandung</option>
                              <option value="Wali Resmi">Wali Resmi</option>
                              <option value="Guru / Pembina Sekolah">Guru / Pembina Sekolah</option>
                            </select>
                          </div>

                          <label className="flex items-start gap-3 pt-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={guardianConsent}
                              onChange={(e) => setGuardianConsent(e.target.checked)}
                              className="w-4 h-4 mt-0.5 rounded accent-[#D91147] shrink-0"
                            />
                            <span className="text-xs text-[#111216] leading-relaxed">
                              Saya menyatakan bahwa orang tua/wali telah memberikan persetujuan
                              tertulis untuk pendaftaran profil identitas atlet digital ini (Syarat
                              &amp; Ketentuan v1.0-2026).
                            </span>
                          </label>
                        </motion.div>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                        Langkah 02 / Riwayat Organisasi
                      </span>
                      <h2 className="text-3xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                        Tahun Berdiri &amp; Domisili
                      </h2>
                      <p className="text-sm text-[#4E5260] mt-2 mb-6 leading-relaxed">
                        Organisasi, komunitas, venue, dan EO memerlukan catatan tahun mulai
                        beroperasi sebagai bagian dari kredensial kartu.
                      </p>

                      <div>
                        <label
                          htmlFor="wizard-founded-year"
                          className="block text-xs font-mono font-bold uppercase tracking-wider text-[#4E5260] mb-2"
                        >
                          Tahun Berdiri / Mulai Beroperasi
                        </label>
                        <input
                          id="wizard-founded-year"
                          type="number"
                          min={1990}
                          max={new Date().getFullYear()}
                          value={attributes.founded_year || 2022}
                          onChange={(e) =>
                            setAttributes((prev) => ({
                              ...prev,
                              founded_year: parseInt(e.target.value, 10),
                            }))
                          }
                          className="w-full h-12 bg-[#FAF9F5] border border-[#111216]/20 rounded-lg px-4 text-sm font-mono text-[#111216] outline-none focus:border-[#D91147]"
                        />
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {/* ========================================================= */}
              {/* STEP 3: IDENTITAS & ATRIBUT KHUSUS BIDANG                 */}
              {/* ========================================================= */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col"
                >
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Langkah 03 / Data Utama Entitas
                  </span>
                  <h2 className="text-3xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                    Identitas &amp; Atribut
                  </h2>
                  <p className="text-sm text-[#4E5260] mt-2 mb-6 leading-relaxed">
                    Isi data {entityDef.singularLabel.toLowerCase()} Anda. Kartu pratinjau di sisi
                    kanan akan langsung diperbarui secara real-time.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-5 pb-5 border-b border-[#111216]/14">
                    <div>
                      <label className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-[#4E5260] mb-1.5">
                        Nama Lengkap / Tampilan <span className="text-[#B80D3B]">*</span>
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={
                          entityType === "team"
                            ? "Contoh: Singkarak Legion Esports"
                            : entityType === "school"
                            ? "Contoh: SMAN 1 Padang (Ekskul Esport)"
                            : entityType === "campus"
                            ? "Contoh: UKM Esport Universitas Andalas"
                            : entityType === "coach"
                            ? "Contoh: Hendra Pratama, S.Pd"
                            : entityType === "venue"
                            ? "Contoh: Marawa Gaming Arena"
                            : entityType === "community"
                            ? "Contoh: Komunitas Esport Bukittinggi"
                            : entityType === "organizer"
                            ? "Contoh: Ranah Minang Championship EO"
                            : "Contoh: Fikri Alamsyah Putra"
                        }
                        maxLength={100}
                        className="w-full h-11 bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] rounded-lg px-3.5 text-xs text-[#111216] placeholder:text-[#666A78] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-[#4E5260] mb-1.5">
                        Domisili Wilayah (Sumatera Barat) <span className="text-[#B80D3B]">*</span>
                      </label>
                      <select
                        value={regionCode}
                        onChange={(e) => setRegionCode(e.target.value)}
                        className="w-full h-11 bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#D91147] rounded-lg px-3.5 text-xs text-[#111216] outline-none cursor-pointer"
                      >
                        {REGIONS_DETAIL.map((r) => (
                          <option key={r.code} value={r.code} className="bg-[#FAF9F5] text-[#111216]">
                            {r.name} ({r.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <DynamicEntityFields
                    entityType={entityType}
                    attributes={attributes}
                    onChange={(key, val) => setAttributes((prev) => ({ ...prev, [key]: val }))}
                    bio={bio}
                    onBioChange={setBio}
                    tone="light"
                  />
                </motion.div>
              )}

              {/* ========================================================= */}
              {/* STEP 4: FOTO / LOGO                                       */}
              {/* ========================================================= */}
              {step === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col"
                >
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Langkah 04 / Identitas Visual
                  </span>
                  <h2 className="text-3xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                    {entityType === "team" ||
                    entityType === "community" ||
                    entityType === "campus" ||
                    entityType === "school" ||
                    entityType === "organizer"
                      ? "Unggah Logo Resmi"
                      : entityType === "venue"
                      ? "Unggah Foto Sampul & Logo"
                      : "Foto Profil Atlet"}
                  </h2>
                  <p className="text-sm text-[#4E5260] mt-2 mb-6 leading-relaxed">
                    Potong dan sesuaikan gambar untuk kartu digital 5:7. Gambar dikonversi otomatis
                    ke WebP tanpa metadata lokasi GPS.
                  </p>

                  {(() => {
                    const activeVisualUrl =
                      entityType === "venue" ? coverUrl || avatarUrl : avatarUrl;
                    return (
                      <div className="py-8 px-6 border-y border-[#111216]/14 bg-[#FAF9F5] flex flex-col sm:flex-row items-center gap-6 mb-5">
                        <div className="relative shrink-0">
                          {activeVisualUrl ? (
                            <div
                              className={`${
                                entityType === "venue" && coverUrl
                                  ? "w-44 h-28"
                                  : "w-28 h-36"
                              } rounded-lg overflow-hidden border-2 border-[#111216] relative group`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={activeVisualUrl}
                                alt={entityType === "venue" ? "Foto Venue" : "Foto Profil"}
                                className={`w-full h-full object-cover ${
                                  entityType === "player" || entityType === "coach"
                                    ? "object-top"
                                    : "object-center"
                                }`}
                              />
                            </div>
                          ) : (
                            <InitialsAvatar
                              name={displayName}
                              entityType={entityType}
                              size="xl"
                              isMinorProtected={isUnder18 && !privacy.fotoPublik}
                            />
                          )}
                        </div>

                        <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-3">
                          <div className="text-sm font-bold text-[#111216]">
                            {activeVisualUrl
                              ? entityType === "venue"
                                ? "Foto Sampul / Logo Venue Siap Dipasang"
                                : "Foto Siap Dipasang di Kartu"
                              : "Belum Ada Foto Terpasang"}
                          </div>
                          <p className="text-xs text-[#4E5260] max-w-sm leading-relaxed">
                            Gunakan potret jelas (atlet/pelatih), foto interior arena (venue), atau
                            emblem berlatar bersih untuk organisasi. Anda tetap bisa melewati tahap
                            ini dan mengunggah sampul serta foto profil kapan saja di Studio Profil.
                          </p>
                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setCropperType(getEntityCropperType());
                                setCropperOpen(true);
                              }}
                              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#111216] hover:bg-[#D91147] text-[#FAF9F5] text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <Upload className="w-4 h-4" />
                              <span>
                                {activeVisualUrl
                                  ? "Ganti Foto"
                                  : entityType === "venue"
                                  ? "Unggah Foto Sampul Venue"
                                  : "Unggah & Potong Foto"}
                              </span>
                            </button>

                            {entityType === "venue" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCropperType("logo");
                                  setCropperOpen(true);
                                }}
                                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#111216]/25 hover:border-[#111216] text-xs font-bold text-[#111216] transition-colors cursor-pointer"
                              >
                                {avatarUrl ? "Ganti Logo Venue" : "Unggah Logo Venue"}
                              </button>
                            )}

                            {activeVisualUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAvatarUrl("");
                                  setCoverUrl("");
                                }}
                                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#111216]/20 hover:border-[#111216] text-xs font-semibold text-[#4E5260] hover:text-[#111216] transition-colors cursor-pointer"
                              >
                                Gunakan Inisial
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {isUnder18 && (
                    <div className="p-4 border-l-4 border-[#8A6208] bg-[#FAF9F5] flex items-start gap-3 text-xs text-[#4E5260]">
                      <Lock className="w-4 h-4 shrink-0 text-[#8A6208] mt-0.5" />
                      <span>
                        <strong className="text-[#111216]">Perlindungan Anak:</strong> Karena atlet
                        berusia di bawah 18 tahun, foto tidak akan ditampilkan secara publik kecuali
                        Anda mengaktifkannya pada langkah Privasi Data.
                      </span>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ========================================================= */}
              {/* STEP 5: PRIVASI DATA (UU PDP)                             */}
              {/* ========================================================= */}
              {step === 5 && (
                <motion.div
                  key="step-5"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col"
                >
                  <div className="flex flex-wrap items-end justify-between gap-4 mb-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                        Langkah 05 / Kontrol UU PDP
                      </span>
                      <h2 className="text-3xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                        Privasi Data
                      </h2>
                    </div>

                    {/* Architectural Underline Mode Toggle */}
                    <div className="flex items-center gap-4 border-b border-[#111216]/16">
                      <button
                        type="button"
                        onClick={() => setPreviewMode("owner")}
                        className={`pb-2 text-xs font-mono font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                          previewMode === "owner"
                            ? "border-[#D91147] text-[#111216]"
                            : "border-transparent text-[#4E5260] hover:text-[#111216]"
                        }`}
                      >
                        Tampilan Anda
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode("public")}
                        className={`pb-2 text-xs font-mono font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                          previewMode === "public"
                            ? "border-[#D91147] text-[#111216]"
                            : "border-transparent text-[#4E5260] hover:text-[#111216]"
                        }`}
                      >
                        Tampilan Publik
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#4E5260] mb-6 leading-relaxed">
                    Kontrol data mana yang terlihat oleh pengunjung direktori publik ESPORT SUMBAR.
                  </p>

                  <div className="border-y border-[#111216]/14 divide-y divide-[#111216]/12">
                    {[
                      {
                        key: "kontak",
                        label: "Nomor Kontak & WhatsApp",
                        desc: "Hanya terlihat oleh Admin Verifikator jika disetel privat.",
                        isPublic: privacy.kontak,
                      },
                      ...(entityType === "player" || entityType === "coach"
                        ? [
                            {
                              key: "tglLahir",
                              label: "Tanggal Lahir & Usia Spesifik",
                              desc: "Publik hanya melihat kategori divisi (Junior / Senior).",
                              isPublic: privacy.tglLahir,
                            },
                          ]
                        : []),
                      {
                        key: "statistik",
                        label: "Statistik Pertandingan & Riwayat",
                        desc: "Menampilkan prestasi, ESBR rating, dan rekam jejak turnamen.",
                        isPublic: privacy.statistik,
                      },
                      ...(isUnder18
                        ? [
                            {
                              key: "fotoPublik",
                              label: "Tampilkan Foto di Profil Publik",
                              desc: "Memerlukan persetujuan wali untuk tampil di direktori.",
                              isPublic: privacy.fotoPublik,
                            },
                          ]
                        : []),
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="py-4 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3">
                          {item.isPublic ? (
                            <Eye className="w-4 h-4 text-[#116B42] shrink-0 mt-0.5" />
                          ) : (
                            <Lock className="w-4 h-4 text-[#8A6208] shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="text-sm font-bold text-[#111216]">{item.label}</div>
                            <div className="text-xs text-[#4E5260] mt-0.5">{item.desc}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPrivacy((prev) => ({
                              ...prev,
                              [item.key]: !prev[item.key as keyof typeof privacy],
                            }))
                          }
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-colors border cursor-pointer shrink-0 ${
                            item.isPublic
                              ? "bg-[#116B42] border-[#116B42] text-white"
                              : "bg-[#FAF9F5] border-[#8A6208]/40 text-[#8A6208]"
                          }`}
                        >
                          {item.isPublic ? "PUBLIK" : "PRIVAT"}
                        </button>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* ========================================================= */}
              {/* STEP 6: TINJAU & TERBITKAN + POST-ISSUANCE LAUNCHPAD      */}
              {/* ========================================================= */}
              {step === 6 && (
                <motion.div
                  key="step-6"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col"
                >
                  {!issuedResult ? (
                    <>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                        Langkah 06 / Penerbitan Resmi
                      </span>
                      <h2 className="text-3xl font-heading font-black uppercase text-[#111216] tracking-tight mt-1">
                        Tinjau &amp; Terbitkan
                      </h2>
                      <p className="text-sm text-[#4E5260] mt-2 mb-6 leading-relaxed">
                        Pastikan seluruh identitas sudah benar. Nomor seri ESPORT ID akan diterbitkan
                        langsung ke basis data resmi Sumatera Barat.
                      </p>

                      {/* Completeness Hairline Strip */}
                      <div className="py-4 px-5 bg-[#0B0C10] text-[#F7F6F2] rounded-lg mb-6 flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Trophy className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                            <span className="text-xs font-heading font-black uppercase tracking-wider">
                              Tier Awal: {rarityTier.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-[#A8ABB6] mt-0.5">
                            Kelengkapan data: <strong className="text-[#F7F6F2]">{completenessScore}%</strong>
                          </p>
                        </div>
                        <div className="w-28 h-2 bg-white/12 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#D8A93A]"
                            style={{ width: `${completenessScore}%` }}
                          />
                        </div>
                      </div>

                      {/* Divided Hairline Ledger Summary (Zero Nested Boxes) */}
                      <dl className="grid grid-cols-1 sm:grid-cols-2 border-y border-[#111216]/16 divide-y sm:divide-y-0">
                        <div className="py-4 sm:pr-5 sm:border-b sm:border-r border-[#111216]/14">
                          <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4E5260]">
                            Nama Tampilan
                          </dt>
                          <dd className="text-sm font-bold text-[#111216] mt-1 truncate">
                            {displayName}
                          </dd>
                        </div>
                        <div className="py-4 sm:pl-5 sm:border-b border-[#111216]/14">
                          <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4E5260]">
                            Wilayah Domisili
                          </dt>
                          <dd className="text-sm font-bold text-[#8A6208] mt-1 truncate">
                            {selectedRegion.name}
                          </dd>
                        </div>
                        <div className="py-4 sm:pr-5 sm:border-r border-[#111216]/14">
                          <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4E5260]">
                            {entityType === "team"
                              ? "Divisi Game Utama"
                              : entityType === "community"
                              ? "Game Fokus Komunitas"
                              : entityType === "venue"
                              ? "Kategori Usaha / Venue"
                              : entityType === "campus" || entityType === "school"
                              ? "Game Binaan Utama"
                              : entityType === "coach"
                              ? "Spesialisasi Game"
                              : "Game Utama"}
                          </dt>
                          <dd className="text-sm font-bold text-[#111216] mt-1 truncate">
                            {entityType === "venue"
                              ? (attributes.venue_type || "Gaming Arena").toUpperCase()
                              : activeGame.name}
                          </dd>
                        </div>
                        <div className="py-4 sm:pl-5">
                          <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4E5260]">
                            Status Penerbitan
                          </dt>
                          <dd className="text-sm font-bold text-[#4E5260] mt-1">
                            {needsAdminApproval
                              ? "Menunggu Persetujuan Admin ESPORT SUMBAR"
                              : "Langsung Aktif (Siap Ajukan Verifikasi)"}
                          </dd>
                        </div>
                      </dl>

                      {/* EO Extended Review Summary */}
                      {isOrganizerEntity && (
                        <div className="mt-5 p-4 sm:p-5 rounded-lg bg-[#FAF9F5] border border-[#111216]/14 flex flex-col gap-3">
                          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#111216]">
                            Ringkasan Kredensial Pengajuan Event Organizer
                          </div>
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                                Status Legalitas / Jenis EO
                              </dt>
                              <dd className="font-bold text-[#111216] mt-0.5">
                                {attributes.organization_type || "Event Organizer Independen"}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                                Tahun Berdiri &amp; Cakupan Wilayah
                              </dt>
                              <dd className="font-bold text-[#111216] mt-0.5">
                                {attributes.founded_year || new Date().getFullYear()} ·{" "}
                                {attributes.coverage_area || "Se-Sumatera Barat"}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                                Penanggung Jawab (PIC)
                              </dt>
                              <dd className="font-bold text-[#111216] mt-0.5">
                                {attributes.manager_name || "-"}{" "}
                                <span className="font-normal text-[#4E5260]">
                                  ({attributes.manager_role || "-"})
                                </span>
                              </dd>
                            </div>
                            <div>
                              <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                                Portofolio / Media Sosial Resmi
                              </dt>
                              <dd className="font-mono font-semibold text-[#111216] mt-0.5 truncate">
                                {attributes.portfolio_url || "-"}
                              </dd>
                            </div>
                            <div className="sm:col-span-2 pt-2 border-t border-[#111216]/10">
                              <dt className="font-mono text-[10px] uppercase text-[#4E5260]">
                                Rekam Jejak / Rencana Penyelenggaraan Event
                              </dt>
                              <dd className="text-[#4E5260] mt-1 leading-relaxed">
                                {attributes.experience_summary || "-"}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      )}

                      {/* Dedicated Mandatory 6-Clause EO Syarat & Ketentuan Gate (v12-eo-strict-2026) */}
                      {isOrganizerEntity ? (
                        <div className="mt-6 rounded-lg border-2 border-[#D91147]/35 bg-[#FAF9F5] overflow-hidden">
                          <div className="px-5 py-3.5 bg-[#111216] text-[#F7F6F2] flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-heading font-black uppercase tracking-wide">
                              <FileCheck2 className="w-4 h-4 text-[#D8A93A] shrink-0" aria-hidden="true" />
                              <span>
                                Dokumen Syarat &amp; Ketentuan Resmi Event Organizer ESPORT SUMBAR
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-[#D91147] text-white font-mono text-[10px] font-bold">
                              v12-eo-strict-2026
                            </span>
                          </div>

                          <div
                            tabIndex={0}
                            aria-label="Dokumen 6 Pasal Syarat dan Ketentuan Resmi Event Organizer ESPORT SUMBAR"
                            className="p-5 max-h-72 overflow-y-auto border-b border-[#111216]/14 bg-white space-y-3.5 text-xs text-[#2B2E38] leading-relaxed"
                          >
                            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#B80D3B]">
                              Baca seluruh 6 pasal berikut sebelum menyetujui pengajuan EO:
                            </p>

                            <div>
                              <h4 className="font-bold text-[#111216]">
                                Pasal 1. Keabsahan Identitas &amp; Anti-Penipuan
                              </h4>
                              <p className="mt-0.5 text-[#4E5260]">
                                Penyelenggara menjamin seluruh data organisasi, nama penanggung jawab
                                (PIC), nomor WhatsApp dan email resmi panitia, alamat sekretariat,
                                serta tautan portofolio yang didaftarkan adalah benar, aktif, dan
                                bukan milik pihak lain tanpa surat mandat resmi.
                              </p>
                            </div>

                            <div>
                              <h4 className="font-bold text-[#111216]">
                                Pasal 2. Transparansi Biaya &amp; Jaminan Pencairan Hadiah
                              </h4>
                              <p className="mt-0.5 text-[#4E5260]">
                                Penyelenggara wajib mencantumkan biaya pendaftaran (entry fee),
                                mekanisme pengembalian dana apabila turnamen dibatalkan, serta rincian
                                dan jadwal pencairan hadiah secara transparan. Penyelenggara
                                bertanggung jawab penuh atas pencairan hadiah pemenang tepat waktu.
                              </p>
                            </div>

                            <div>
                              <h4 className="font-bold text-[#111216]">
                                Pasal 3. Integritas Pertandingan &amp; Larangan Match-Fixing / Joki ESBR
                              </h4>
                              <p className="mt-0.5 text-[#4E5260]">
                                Penyelenggara dilarang keras memanipulasi hasil pertandingan, membuat
                                bracket atau peserta fiktif, terlibat dalam match-fixing, atau
                                merekayasa laporan skor demi menaikkan rating ESBR pemain maupun tim.
                              </p>
                            </div>

                            <div>
                              <h4 className="font-bold text-[#111216]">
                                Pasal 4. Perlindungan Data Peserta Sesuai UU PDP No. 27/2022
                              </h4>
                              <p className="mt-0.5 text-[#4E5260]">
                                Seluruh data peserta yang dikumpulkan melalui turnamen hanya boleh
                                dipakai untuk kebutuhan administrasi kompetisi, verifikasi kehadiran,
                                dan penyaluran hadiah. Penyelenggara dilarang memperjualbelikan atau
                                menyebarkan data pribadi peserta kepada pihak ketiga.
                              </p>
                            </div>

                            <div>
                              <h4 className="font-bold text-[#111216]">
                                Pasal 5. Persetujuan Wajib Admin Sebelum Penerbitan Event &amp; Tier Rating
                              </h4>
                              <p className="mt-0.5 text-[#4E5260]">
                                Setiap akun Event Organizer masuk antrean peninjauan dan wajib
                                disetujui oleh Admin ESPORT SUMBAR terlebih dahulu sebelum profil
                                tampil publik atau dapat menerbitkan turnamen. Penyelenggaraan
                                turnamen ber-rating ESBR Tier 1 hingga Tier 4 wajib mematuhi syarat
                                Verifikasi Emas dan persetujuan tier dari Admin.
                              </p>
                            </div>

                            <div>
                              <h4 className="font-bold text-[#111216]">
                                Pasal 6. Sanksi Pembatalan, Pencabutan Status &amp; Pemblokiran Permanen
                              </h4>
                              <p className="mt-0.5 text-[#4E5260]">
                                Apabila ditemukan indikasi penipuan, kelalaian pencairan hadiah,
                                pemalsuan data PIC, atau pelanggaran kode etik kompetisi, Admin
                                ESPORT SUMBAR berhak membatalkan turnamen, mencabut status persetujuan
                                maupun lencana EO, dan memblokir akun penyelenggara secara permanen.
                              </p>
                            </div>
                          </div>

                          <div className="p-5 flex flex-col gap-3.5 bg-[#FAF9F5]">
                            <label className="flex items-start gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={eoClauseIdentity}
                                onChange={(e) => setEoClauseIdentity(e.target.checked)}
                                className="mt-0.5 w-4 h-4 rounded accent-[#D91147] shrink-0 cursor-pointer"
                              />
                              <span className="text-xs font-semibold text-[#111216] leading-relaxed">
                                Saya telah membaca seluruh 6 pasal Syarat &amp; Ketentuan EO ESPORT
                                SUMBAR dan menjamin keaslian data PIC, kontak WhatsApp/email, serta
                                portofolio yang saya daftarkan.
                              </span>
                            </label>

                            <label className="flex items-start gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={eoClauseIntegrity}
                                onChange={(e) => setEoClauseIntegrity(e.target.checked)}
                                className="mt-0.5 w-4 h-4 rounded accent-[#D91147] shrink-0 cursor-pointer"
                              />
                              <span className="text-xs font-semibold text-[#111216] leading-relaxed">
                                Saya bertanggung jawab penuh atas transparansi biaya pendaftaran,
                                pencairan hadiah turnamen tepat waktu, serta larangan segala bentuk
                                kecurangan, penipuan, dan manipulasi skor ESBR.
                              </span>
                            </label>

                            <label className="flex items-start gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={eoClauseGovernance}
                                onChange={(e) => setEoClauseGovernance(e.target.checked)}
                                className="mt-0.5 w-4 h-4 rounded accent-[#D91147] shrink-0 cursor-pointer"
                              />
                              <span className="text-xs font-semibold text-[#111216] leading-relaxed">
                                Saya memahami bahwa pendaftaran EO masuk antrean verifikasi Admin
                                ESPORT SUMBAR dan bersedia menerima penolakan, pencabutan status,
                                atau pemblokiran akun apabila melanggar ketentuan.
                              </span>
                            </label>
                          </div>
                        </div>
                      ) : needsAdminApproval ? (
                        <div className="mt-6 p-5 border-l-4 border-[#D91147] bg-[#FAF9F5] flex flex-col gap-4">
                          <div className="flex items-center gap-2 text-xs font-heading font-black uppercase tracking-wide text-[#B80D3B]">
                            <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>
                              Syarat &amp; Ketentuan Pendaftaran Organisasi / Instansi / Venue
                            </span>
                          </div>
                          <ul className="space-y-2 text-xs text-[#4E5260] list-disc pl-4 leading-relaxed">
                            <li>
                              <strong className="text-[#111216]">Keaslian Data Pengurus:</strong>{" "}
                              Seluruh nama lembaga, alamat, dan penanggung jawab yang didaftarkan
                              adalah benar dan dapat dipertanggungjawabkan.
                            </li>
                            <li>
                              <strong className="text-[#111216]">Larangan Klaim Sepihak:</strong>{" "}
                              Dilarang mendaftarkan nama sekolah, kampus, komunitas, atau
                              warnet/venue milik pihak lain tanpa mandat resmi.
                            </li>
                            <li>
                              <strong className="text-[#111216]">
                                Moderasi &amp; Penangguhan:
                              </strong>{" "}
                              Admin ESPORT SUMBAR berhak meminta dokumen tambahan, menolak, atau
                              menangguhkan profil apabila ditemukan pemalsuan data atau pelanggaran.
                            </li>
                            <li>
                              <strong className="text-[#111216]">
                                Wajib Persetujuan Admin ESPORT SUMBAR:
                              </strong>{" "}
                              Profil kategori ini wajib melewati persetujuan Admin sebelum tampil di
                              direktori publik atau membuka sistem booking PC venue.
                            </li>
                          </ul>
                          <label className="flex items-start gap-3 pt-2 border-t border-[#111216]/12 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={orgTermsAccepted}
                              onChange={(e) => setOrgTermsAccepted(e.target.checked)}
                              className="mt-0.5 w-4 h-4 rounded accent-[#D91147] shrink-0 cursor-pointer"
                            />
                            <span className="text-xs font-semibold text-[#111216] leading-relaxed">
                              Saya menyatakan sebagai perwakilan resmi dan menyetujui seluruh Syarat
                              &amp; Ketentuan Organisasi, Instansi, dan Venue ESPORT SUMBAR
                              (v6-org-2026).
                            </span>
                          </label>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    /* ======================================================= */
                    /* POST-ISSUANCE SUCCESS SCREEN + 3-STEP LAUNCHPAD         */
                    /* ======================================================= */
                    <div className="flex flex-col gap-7">
                      {/* Arena Obsidian Official Issuance Banner */}
                      <div className="bg-[#0B0C10] text-[#F7F6F2] rounded-xl overflow-hidden">
                        <MarawaTopRule />
                        <div className="p-6 sm:p-7 flex flex-col gap-5">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#D8A93A]">
                                {issuedResult.approvalStatus === "pending_approval"
                                  ? "Menunggu Persetujuan Admin ESPORT SUMBAR"
                                  : "Terdaftar Resmi di Basis Data Sumbar"}
                              </span>
                              <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-1">
                                {issuedResult.approvalStatus === "pending_approval"
                                  ? "Pendaftaran Organisasi Diterima"
                                  : "Kartu ESPORT ID Berhasil Diterbitkan"}
                              </h2>
                            </div>
                            <span
                              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                issuedResult.approvalStatus === "pending_approval"
                                  ? "bg-[#D8A93A]/20 text-[#D8A93A]"
                                  : "bg-[#2BB673]/20 text-[#2BB673]"
                              }`}
                            >
                              {issuedResult.approvalStatus === "pending_approval" ? (
                                <Clock className="w-5 h-5" />
                              ) : (
                                <Check className="w-5 h-5" />
                              )}
                            </span>
                          </div>

                          {issuedResult.approvalStatus === "pending_approval" ? (
                            <div className="p-3.5 border-l-4 border-[#D8A93A] bg-[#14161D] text-xs text-[#E5E7EB] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <strong className="text-[#D8A93A] block mb-0.5">
                                  Status: Menunggu Persetujuan Admin ESPORT SUMBAR
                                </strong>
                                Tim Admin akan meninjau pendaftaran Anda sebelum profil tampil di
                                direktori publik, dapat membuat turnamen EO, atau menerima booking PC
                                venue. Jika Admin baru saja menyetujui, klik tombol di samping untuk
                                menyegarkan status.
                              </div>
                              <button
                                type="button"
                                disabled={checkingApproval}
                                onClick={checkLiveIssuedApproval}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/18 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${checkingApproval ? "animate-spin" : ""}`} />
                                <span>{checkingApproval ? "Memeriksa..." : "Cek Status ACC"}</span>
                              </button>
                            </div>
                          ) : (
                            needsAdminApproval && (
                              <div className="p-3.5 border-l-4 border-[#2BB673] bg-[#0F241B] text-xs text-[#E6F7EF] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                  <strong className="text-[#34D399] block mb-0.5">
                                    Disetujui Admin ESPORT SUMBAR!
                                  </strong>
                                  Profil Anda sudah aktif di publik dan siap digunakan sekarang.
                                </div>
                                {entityType === "organizer" && (
                                  <Link
                                    href={`/me/organizer/tournaments/new?org=${issuedResult.profileId}`}
                                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                                  >
                                    <Trophy className="w-3.5 h-3.5" />
                                    <span>Buat Turnamen Sekarang</span>
                                  </Link>
                                )}
                                {entityType === "venue" && (
                                  <Link
                                    href={`/me/venue?venue=${issuedResult.profileId}`}
                                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                                  >
                                    <Monitor className="w-3.5 h-3.5" />
                                    <span>Atur Zona PC &amp; Booking</span>
                                  </Link>
                                )}
                              </div>
                            )
                          )}

                          <div className="pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <span className="font-mono text-[10px] uppercase tracking-widest text-[#A8ABB6] block">
                                Nomor Seri ESPORT ID Anda
                              </span>
                              <span className="font-mono text-lg sm:text-xl font-bold text-[#D8A93A] tracking-wider">
                                {issuedResult.esportId}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={handleCopyEsportId}
                                className="min-h-[40px] px-3.5 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-mono font-bold text-[#F7F6F2] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {copiedId ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#2BB673]" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Salin ID</span>
                                  </>
                                )}
                              </button>
                              <Link
                                href={`/me/edit?profile=${issuedResult.profileId}`}
                                className="min-h-[40px] px-3.5 rounded-lg border border-white/24 hover:bg-white hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Studio Sampul &amp; Profil</span>
                              </Link>
                              <Link
                                href={`/me/card?profile=${issuedResult.profileId}`}
                                className="min-h-[40px] px-4 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>Lihat Kartu Saya</span>
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3-Step "Langkah Selanjutnya" Launchpad */}
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                          Rencana Karier &amp; Aktivasi
                        </span>
                        <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1">
                          Langkah Selanjutnya
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4E5260] mt-1 mb-5">
                          Lengkapi tahapan berikut untuk mempercantik profil, membuka Segel Emas
                          Verifikasi, dan mengaktifkan ekosistem resmi Sumatera Barat.
                        </p>

                        <ol className="border-y border-[#111216]/16 divide-y divide-[#111216]/14">
                          {/* Step 1: Verification */}
                          <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                              <span className="font-mono text-xs font-bold text-white bg-[#D91147] w-7 h-7 rounded-md inline-flex items-center justify-center shrink-0">
                                01
                              </span>
                              <div>
                                <div className="text-sm font-bold text-[#111216] flex items-center gap-2">
                                  <ShieldCheck className="w-4 h-4 text-[#8A6208]" />
                                  <span>Ajukan Verifikasi 1 Pintu</span>
                                </div>
                                <p className="text-xs text-[#4E5260] mt-0.5 leading-relaxed">
                                  Unggah bukti in-game atau keterangan non-KTP untuk membuka Lencana
                                  Emas dan tier kartu Elite / Legend.
                                </p>
                              </div>
                            </div>
                            <Link
                              href={`/me/verification?profile=${issuedResult.profileId}`}
                              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                            >
                              <span>Ajukan Verifikasi</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </li>

                          {/* Step 2: Ecosystem */}
                          <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                              <span className="font-mono text-xs font-bold text-[#FAF9F5] bg-[#111216] w-7 h-7 rounded-md inline-flex items-center justify-center shrink-0">
                                02
                              </span>
                              <div>
                                <div className="text-sm font-bold text-[#111216] flex items-center gap-2">
                                  <Network className="w-4 h-4 text-[#B80D3B]" />
                                  <span>Hubungkan Ekosistem 8 Entitas</span>
                                </div>
                                <p className="text-xs text-[#4E5260] mt-0.5 leading-relaxed">
                                  Kirim pengajuan roster Tim, koneksi Pelatih, Komunitas, Venue,
                                  UKM Kampus, atau Ekskul Sekolah secara dua arah.
                                </p>
                              </div>
                            </div>
                            <Link
                              href={`/me/ecosystem?profile=${issuedResult.profileId}`}
                              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#111216]/28 hover:bg-[#111216] hover:text-[#FAF9F5] text-[#111216] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
                            >
                              <span>Hubungkan Ekosistem</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </li>

                          {/* Step 3: EO / Venue / Tournaments */}
                          <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                              <span className="font-mono text-xs font-bold text-[#FAF9F5] bg-[#111216] w-7 h-7 rounded-md inline-flex items-center justify-center shrink-0">
                                03
                              </span>
                              <div>
                                <div className="text-sm font-bold text-[#111216] flex items-center gap-2">
                                  {entityType === "venue" ? (
                                    <Monitor className="w-4 h-4 text-[#B80D3B]" />
                                  ) : (
                                    <Trophy className="w-4 h-4 text-[#8A6208]" />
                                  )}
                                  <span>
                                    {entityType === "organizer"
                                      ? "Buka Workspace EO & Buat Turnamen"
                                      : entityType === "venue"
                                      ? "Atur Zona PC, Tarif & Booking Venue"
                                      : "Lihat Turnamen & Naikkan Rating OVR"}
                                  </span>
                                </div>
                                <p className="text-xs text-[#4E5260] mt-0.5 leading-relaxed">
                                  {entityType === "organizer"
                                    ? "Kelola klasifikasi turnamen, buka pendaftaran tim atau solo, dan input hasil resmi."
                                    : entityType === "venue"
                                    ? "Tambahkan zona Reguler PC, VIP Arena, atau Bootcamp Room beserta tarif per jam untuk menerima booking gamer."
                                    : "Ikuti turnamen terbuka se-Sumatera Barat untuk mengumpulkan ESBR Points dan menaikkan peringkat."}
                                </p>
                              </div>
                            </div>
                            <Link
                              href={
                                entityType === "organizer"
                                  ? "/me/organizer"
                                  : entityType === "venue"
                                  ? `/me/venue?venue=${issuedResult.profileId}`
                                  : "/tournaments"
                              }
                              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#111216]/28 hover:bg-[#111216] hover:text-[#FAF9F5] text-[#111216] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
                            >
                              <span>
                                {entityType === "organizer"
                                  ? "Buka EO Workspace"
                                  : entityType === "venue"
                                  ? "Kelola Venue & PC"
                                  : "Lihat Turnamen"}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </li>
                        </ol>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action Footer Bar */}
          {!issuedResult && (
            <div className="pt-6 mt-8 border-t border-[#111216]/14 flex items-center justify-between gap-4">
              <div>
                {step > 1 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={isFinishing}
                    className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#111216]/24 hover:bg-[#111216] hover:text-[#FAF9F5] text-xs font-bold text-[#111216] transition-colors cursor-pointer"
                  >
                    Sebelumnya
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleNext}
                disabled={isFinishing || (step === 6 && !termsSatisfied)}
                className="min-h-[46px] px-7 py-3 rounded-lg font-heading font-bold text-sm tracking-wider uppercase transition-all active:scale-[0.985] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed bg-[#D91147] hover:bg-[#B80D3B] text-white cursor-pointer"
              >
                {isFinishing ? (
                  <span>Menerbitkan Kartu...</span>
                ) : step === 6 ? (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {needsAdminApproval
                        ? "Ajukan Pendaftaran Organisasi"
                        : "Buat Profil & Terbitkan Kartu"}
                    </span>
                  </>
                ) : (
                  <>
                    <span>Lanjut</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* RIGHT COLUMN (5/12): STICKY ARENA OBSIDIAN LIVE CARD STAGE          */}
      {/* =================================================================== */}
      <aside className="hidden lg:flex lg:col-span-5 lg:sticky lg:top-0 lg:h-screen bg-[#0B0C10] text-[#F7F6F2] flex-col justify-between border-l border-white/10">
        <MarawaTopRule />

        <div className="px-8 py-4 border-b border-white/10 flex items-center justify-between text-xs font-mono">
          <span className="text-[#A8ABB6] uppercase tracking-wider">
            {previewMode === "public" ? "Pratinjau Publik" : "Pratinjau Real-Time"}
          </span>
          <span className="text-[#D8A93A] font-bold tabular-nums">
            KELENGKAPAN {completenessScore}%
          </span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-8 py-6">
          <EsportCard
            type={entityType as any}
            rarity={rarityTier}
            verification="unverified"
            data={cardPreviewData}
            size="md"
            interactive={true}
          />
          <p className="mt-5 text-xs font-mono text-[#A8ABB6] text-center">
            Klik atau sorot kartu untuk memeriksa sisi belakang QR &amp; afiliasi
          </p>
        </div>

        <div className="px-8 py-4 border-t border-white/10 bg-[#13151C]/70 grid grid-cols-3 divide-x divide-white/10 text-center">
          <div className="px-2">
            <span className="block text-[10px] font-mono uppercase text-[#A8ABB6]">Entitas</span>
            <span className="block text-xs font-bold text-[#F7F6F2] mt-0.5 truncate">
              {entityDef.singularLabel}
            </span>
          </div>
          <div className="px-2">
            <span className="block text-[10px] font-mono uppercase text-[#A8ABB6]">Wilayah</span>
            <span className="block text-xs font-bold text-[#D8A93A] mt-0.5 truncate">
              {selectedRegion.code}
            </span>
          </div>
          <div className="px-2">
            <span className="block text-[10px] font-mono uppercase text-[#A8ABB6]">Tier</span>
            <span className="block text-xs font-bold text-[#F7F6F2] mt-0.5 uppercase">
              {rarityTier}
            </span>
          </div>
        </div>
      </aside>

      {/* MODAL KONFIRMASI PEMILIHAN BIDANG */}
      {showEntityConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-entity-title"
        >
          <div className="w-full max-w-md rounded-xl bg-[#FAF9F5] border border-[#111216]/16 text-[#111216] overflow-hidden shadow-panel">
            <MarawaTopRule />
            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#111216] flex items-center justify-center text-[#D8A93A] shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="confirm-entity-title"
                    className="font-heading font-black text-lg text-[#111216] uppercase"
                  >
                    Konfirmasi Jenis Profil
                  </h3>
                  <p className="text-[11px] font-mono font-bold text-[#B80D3B]">
                    {entityType === "player" || entityType === "coach"
                      ? "Profil Pribadi + Hak Co-Manager Organisasi"
                      : "Profil Organisasi (Mendukung Co-Manager)"}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#4E5260] leading-relaxed">
                Anda akan menerbitkan kartu resmi kategori{" "}
                <strong className="text-[#111216]">{entityDef.singularLabel}</strong>.{" "}
                {entityType === "player" || entityType === "coach"
                  ? "Setiap akun memiliki 1 profil pribadi dan tetap dapat mendaftarkan atau mengelola organisasi (Tim, Komunitas, Venue, Kampus, Sekolah, atau EO) kapan saja."
                  : "Setelah terbit, Anda dapat mengundang Co-Manager lain untuk membantu pengelolaan profil organisasi ini."}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#111216]/12">
                <button
                  type="button"
                  onClick={() => setShowEntityConfirmModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#111216]/22 text-xs font-bold text-[#111216] hover:bg-[#F3F0E8] cursor-pointer"
                >
                  Ganti Pilihan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEntityConfirmModal(false);
                    setStep(2);
                  }}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold text-xs uppercase cursor-pointer"
                >
                  Lanjutkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CROPPER FOTO */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => setCropperOpen(false)}
        aspectRatioType={cropperType}
        entityName={displayName}
        onUploadSuccess={(url) => {
          if (cropperType === "cover") {
            setCoverUrl(url);
          } else {
            setAvatarUrl(url);
          }
        }}
      />
    </div>
  );
}

export { DesktopCardWizard as UnifiedCardWizard };
