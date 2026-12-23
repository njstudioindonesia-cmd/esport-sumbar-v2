"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ShieldCheck,
  ArrowRight,
  Users,
  Gamepad2,
  Building2,
  GraduationCap,
  Flame,
  Award,
  Lock,
  Trophy,
  Globe,
  AtSign,
  Video,
  MessageSquare,
  Share2,
  Clock,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { ActiveRelationItem } from "@/lib/services/relations";
import type { EntityType } from "@/lib/supabase/database.types";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { SharedProfileActions, VerificationStatusBadge } from "./templates/SharedProfileHeader";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { SectionErrorBoundary } from "@/components/resilience/SectionErrorBoundary";

export interface ProfileHeroMetric {
  label: string;
  value: string | number;
  accent?: "gold" | "crimson" | "default";
}

export interface ProfileTabOption {
  id: string;
  label: string;
}

export interface ProfileViewLayoutProps {
  profile: UnifiedProfileDetail;
  entityBadge: string;
  title: string;
  subtitle?: React.ReactNode;
  statusNote?: React.ReactNode;
  heroBio?: React.ReactNode;
  heroMetrics?: ProfileHeroMetric[];
  extraActions?: React.ReactNode;
  hideDefaultActions?: boolean;
  tabs?: ProfileTabOption[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  children: React.ReactNode;
}

function getSafeDisplayCoverUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\") && !trimmed.includes("\\")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" && parsed.hostname.toLowerCase().endsWith(".supabase.co")) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

interface ResolvedSocialLink {
  key: string;
  label: string;
  display: string;
  href: string | null;
}

function buildSafeSocialLinks(profile: UnifiedProfileDetail): ResolvedSocialLink[] {
  const extended = profile as UnifiedProfileDetail & {
    socialLinks?: Record<string, string>;
  };
  const rawMap: Record<string, string> = {
    ...((profile.attributes?.social_media as Record<string, string>) || {}),
    ...(extended.socialLinks || {}),
  };

  const specs: {
    key: string;
    label: string;
    baseUrl?: string;
  }[] = [
    { key: "instagram", label: "Instagram", baseUrl: "https://instagram.com/" },
    { key: "tiktok", label: "TikTok", baseUrl: "https://tiktok.com/@" },
    { key: "youtube", label: "YouTube", baseUrl: "https://youtube.com/" },
    { key: "discord", label: "Discord" },
    { key: "website", label: "Website" },
  ];

  const items: ResolvedSocialLink[] = [];
  for (const spec of specs) {
    const val = typeof rawMap[spec.key] === "string" ? rawMap[spec.key].trim() : "";
    if (!val) continue;

    let href: string | null = null;
    let display = val;

    if (/^https?:\/\//i.test(val)) {
      try {
        const u = new URL(val);
        if (u.protocol === "https:" || u.protocol === "http:") {
          href = u.toString();
          display = u.hostname.replace(/^www\./, "") + (u.pathname !== "/" ? u.pathname : "");
          if (display.length > 34) display = `${display.slice(0, 31)}...`;
        }
      } catch {
        href = null;
      }
    } else if (!/^[a-z][a-z0-9+.-]*:/i.test(val)) {
      const cleanHandle = val.replace(/^@+/, "").trim();
      if (spec.key === "website") {
        try {
          const u = new URL(`https://${cleanHandle}`);
          href = u.toString();
          display = u.hostname.replace(/^www\./, "");
        } catch {
          href = null;
        }
      } else if (spec.baseUrl && cleanHandle) {
        href = `${spec.baseUrl}${encodeURIComponent(cleanHandle)}`;
        display = `@${cleanHandle}`;
      } else {
        display = val;
      }
    }

    if (display) {
      items.push({ key: spec.key, label: spec.label, display, href });
    }
  }
  return items;
}

/**
 * Canonical V5/V6 Multi-Tonal Editorial Layout for all 8 Public Entity Profiles.
 * Band 1: Full-bleed Arena Obsidian (#0B0C10) with optional cinematic cover banner,
 * Marawa Monolith card stage, tagline, validated socials & owner status notices.
 * Band 2: Full-bleed Warm Editorial Stone (#F3F0E8) open hairline details, ecosystem, and history.
 */
export function ProfileViewLayout({
  profile,
  entityBadge,
  title,
  subtitle,
  statusNote,
  heroBio,
  heroMetrics,
  extraActions,
  hideDefaultActions = false,
  tabs,
  activeTab,
  onTabChange,
  children,
}: ProfileViewLayoutProps) {
  const prefersReduced = useReducedMotion();
  const card = mapProfileToCardVariantItem(profile);
  const safeCoverUrl = getSafeDisplayCoverUrl(
    profile.coverUrl ||
      (typeof profile.attributes?.cover_url === "string" ? profile.attributes.cover_url : null)
  );
  const tagline =
    typeof profile.attributes?.tagline === "string" ? profile.attributes.tagline.trim() : "";
  const socialLinks = buildSafeSocialLinks(profile);
  const approvalStatus = (profile as UnifiedProfileDetail & { approvalStatus?: string })
    .approvalStatus;

  return (
    <div className="w-full flex flex-col">
      {/* Band 1: Full-Bleed Arena Obsidian Hero Stage (with Cinematic Cover Backdrop) */}
      <section className="relative w-full bg-[#0B0C10] text-[#F7F6F2] border-y border-white/12 py-10 sm:py-14 overflow-hidden">
        {safeCoverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeCoverUrl}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-50 pointer-events-none select-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0B0C10]/70 via-[#0B0C10]/80 to-[#0B0C10] pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0B0C10]/75 via-transparent to-[#0B0C10]/60 pointer-events-none"
            />
          </>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {approvalStatus === "pending_approval" && (
            <div className="mb-6 p-4 border-l-4 border-[#D8A93A] bg-[#14161D]/95 text-xs text-[#F7F6F2] flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-[#D8A93A] block">
                  Profil Organisasi Menunggu Persetujuan Admin ESPORT SUMBAR
                </strong>
                <span className="text-[#A8ABB6]">
                  Profil ini belum tampil di pencarian publik hingga disetujui oleh Admin platform.
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: Physical Collector Card (No Wrapper Box!) */}
            <div className="lg:col-span-4 flex flex-col items-center">
              <EsportCard
                type={card.type}
                rarity={card.rarity}
                verification={card.verification}
                data={card.data}
                size="md"
                interactive={true}
              />
            </div>

            {/* Right: Editorial Identity Stage & Actions */}
            <div className="lg:col-span-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#FF4D79]">
                  {entityBadge}
                </span>
                <span className="text-white/20">/</span>
                <span className="font-mono text-xs text-[#A8ABB6]">{profile.esportId}</span>
                <VerificationStatusBadge
                  status={profile.verificationStatus}
                  badgeNo={profile.verifiedBadgeNo}
                />
                {statusNote}
              </div>

              <div>
                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] leading-[0.95]">
                  {title}
                </h1>
                {subtitle && (
                  <div className="text-sm sm:text-base text-[#A8ABB6] mt-2">{subtitle}</div>
                )}
                {tagline && (
                  <p className="text-sm sm:text-base font-medium text-[#E5E7EB] mt-2.5 max-w-2xl">
                    {tagline}
                  </p>
                )}
              </div>

              {heroBio && (
                <div className="border-l-2 border-[#D91147] pl-4 text-sm sm:text-base text-[#F7F6F2]/85 leading-relaxed max-w-2xl">
                  {heroBio}
                </div>
              )}

              {/* Validated Editorial Social Links */}
              {socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                  {socialLinks.map((soc) => {
                    const SocialIcon =
                      soc.key === "instagram"
                        ? AtSign
                        : soc.key === "youtube"
                        ? Video
                        : soc.key === "discord"
                        ? MessageSquare
                        : soc.key === "tiktok"
                        ? Share2
                        : Globe;

                    if (soc.href) {
                      return (
                        <a
                          key={soc.key}
                          href={soc.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#E5E7EB] hover:text-[#D8A93A] transition-colors"
                        >
                          <SocialIcon className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
                          <span>{soc.display}</span>
                          <ExternalLink className="w-3 h-3 opacity-60" aria-hidden="true" />
                        </a>
                      );
                    }

                    return (
                      <span
                        key={soc.key}
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A8ABB6]"
                      >
                        <SocialIcon className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
                        <span>
                          {soc.label}: {soc.display}
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Optional Divided Hairline Metrics */}
              {heroMetrics && heroMetrics.length > 0 && (
                <div
                  className={`grid grid-cols-2 ${
                    heroMetrics.length >= 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"
                  } divide-x divide-white/12 border-y border-white/12 py-4`}
                >
                  {heroMetrics.map((metric, idx) => (
                    <div
                      key={metric.label}
                      className={`${idx > 0 ? "pl-4 sm:pl-5" : ""} pr-4 min-w-0`}
                    >
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block truncate">
                        {metric.label}
                      </span>
                      <span
                        className={`font-heading text-2xl sm:text-3xl font-black mt-0.5 block truncate tabular-nums ${
                          metric.accent === "gold"
                            ? "text-[#D8A93A]"
                            : metric.accent === "crimson"
                            ? "text-[#FF4D79]"
                            : "text-[#F7F6F2]"
                        }`}
                      >
                        {metric.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Action Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/12">
                <div className="flex flex-wrap items-center gap-2.5">
                  {extraActions}
                  <ConnectEntityButton
                    targetProfile={profile}
                    isOwner={Boolean(profile.isOwner)}
                  />
                </div>
                {!hideDefaultActions && (
                  <SharedProfileActions
                    profile={profile}
                    isOwner={Boolean(profile.isOwner)}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Full-Bleed Warm Editorial Stone Open Content */}
      <section className="w-full bg-[#F3F0E8] text-[#111216] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {tabs && tabs.length > 0 && onTabChange && (
            <div
              role="tablist"
              aria-label="Bagian profil"
              className="flex items-center gap-6 border-b border-[#111216]/14 mb-8 overflow-x-auto scrollbar-none"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(tab.id)}
                    className={`relative pb-3.5 font-heading text-base sm:text-lg font-black uppercase tracking-wider whitespace-nowrap min-h-[44px] flex items-center transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#111216]"
                        : "text-[#4E5260] hover:text-[#111216]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {isActive &&
                      (prefersReduced ? (
                        <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#B80D3B]" />
                      ) : (
                        <motion.span
                          layoutId={`profile-tab-${profile.id}`}
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#B80D3B]"
                        />
                      ))}
                  </button>
                );
              })}
            </div>
          )}

          <RevealBlock>{children}</RevealBlock>

          {/* Basic Footer Ad Slot (Isolated so ad errors never affect profile content) */}
          <div className="mt-12 pt-8 border-t border-[#111216]/12">
            <SectionErrorBoundary sectionName="Ruang Iklan" tone="light" silent>
              <AdBannerSlot
                tier="basic"
                placementSlot="profile_basic_footer"
                fallbackPlacements={["profile_sidebar"]}
                tone="light"
              />
            </SectionErrorBoundary>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
   Warm Editorial Stone Sub-Primitives (Shared Across All 8 Profile Templates)
   ============================================================================ */

const ENTITY_LABEL: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "Event Organizer",
};

function getRelationProfileUrl(other: ActiveRelationItem["otherProfile"]) {
  switch (other.entityType) {
    case "player":
      return `/player/${other.slug}`;
    case "coach":
      return `/coach/${other.slug}`;
    case "team":
      return `/team/${other.slug}`;
    case "community":
      return `/community/${other.slug}`;
    case "venue":
      return `/venue/${other.slug}`;
    case "campus":
      return `/campus/${other.slug}`;
    case "school":
      return `/school/${other.slug}`;
    case "organizer":
      return `/organizer/${other.slug}`;
    default:
      return `/profile/${other.slug}`;
  }
}

function EditorialRelationRow({
  item,
  subtitleCustom,
}: {
  item: ActiveRelationItem;
  subtitleCustom?: string;
}) {
  const other = item.otherProfile;
  const url = getRelationProfileUrl(other);
  const specialMeta = other.specialCardType ? getSpecialCardMeta(other.specialCardType) : null;

  return (
    <Link
      href={url}
      className="group py-4 flex items-center justify-between gap-4 hover:bg-[#111216]/[0.03] px-2 -mx-2 transition-colors"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-11 h-11 rounded-md overflow-hidden bg-[#13151C] shrink-0">
          {other.avatarUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={other.avatarUrl}
              alt={other.displayName}
              className="w-full h-full object-cover"
            />
          ) : (
            <InitialsAvatar name={other.displayName} entityType={other.entityType} size="full" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-heading text-lg font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors truncate">
              {other.displayName}
            </span>
            {other.verificationStatus === "verified" && (
              <ShieldCheck className="w-4 h-4 text-[#8A6208] shrink-0" aria-hidden="true" />
            )}
            {specialMeta && (
              <span
                title={other.specialCardLabel || specialMeta.name}
                className="inline-flex items-center gap-1 px-1.5 py-[1.5px] rounded bg-[#0B0C10] font-mono text-[9px] font-extrabold uppercase tracking-wider shrink-0"
                style={{
                  color: specialMeta.primaryAccent,
                  border: `1px solid ${specialMeta.primaryAccent}85`,
                }}
              >
                <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span>{specialMeta.shortLabel}</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-[#4E5260]">
            <span>{subtitleCustom || (other.ign ? `@${other.ign}` : other.esportId)}</span>
            <span>/</span>
            <span className="text-[#8A6208] font-semibold uppercase">
              {ENTITY_LABEL[other.entityType] || other.entityType}
            </span>
            <span>/</span>
            <span className="capitalize">{item.relationType.replace(/_/g, " ")}</span>
          </div>
        </div>
      </div>

      <ArrowRight className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all shrink-0" />
    </Link>
  );
}

function RelationGroupBlock({
  title,
  icon: Icon,
  items,
  emptyText,
  manageHref,
  manageLabel,
  isOwner,
  subtitleFn,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: ActiveRelationItem[];
  emptyText: React.ReactNode;
  manageHref?: string;
  manageLabel?: string;
  isOwner?: boolean;
  subtitleFn?: (item: ActiveRelationItem) => string;
}) {
  return (
    <div className="pb-8 border-b border-[#111216]/14 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#111216] mb-1">
        <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216] flex items-center gap-2">
          <Icon className="w-5 h-5 text-[#B80D3B]" />
          <span>{title}</span>
        </h3>
        {isOwner && manageHref && manageLabel && (
          <Link
            href={manageHref}
            className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
          >
            {manageLabel}
          </Link>
        )}
      </div>

      {items.length > 0 ? (
        <div className="divide-y divide-[#111216]/12">
          {items.map((item) => (
            <EditorialRelationRow
              key={item.id}
              item={item}
              subtitleCustom={subtitleFn ? subtitleFn(item) : undefined}
            />
          ))}
        </div>
      ) : (
        <p className="py-4 text-sm text-[#4E5260]">{emptyText}</p>
      )}
    </div>
  );
}

export function EditorialEcosystemSection({
  profile,
  isOwner = false,
}: {
  profile: UnifiedProfileDetail;
  isOwner?: boolean;
}) {
  const grouped = profile.groupedRelations || {};
  const allActive: ActiveRelationItem[] = Object.values(grouped).flat();
  const manageHref = `/me/ecosystem?profile=${profile.id}`;

  const filterRelations = (targetEntityType?: EntityType, relationType?: string) => {
    return allActive.filter((item) => {
      const matchEntity = !targetEntityType || item.otherProfile.entityType === targetEntityType;
      const matchType = !relationType || item.relationType === relationType;
      return matchEntity && matchType;
    });
  };

  if (profile.entityType === "player") {
    const teams = filterRelations("team");
    const communities = filterRelations("community");
    const institutions = allActive.filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );

    return (
      <div className="flex flex-col gap-8">
        <RelationGroupBlock
          title={`Klub & Tim (${teams.length}/3)`}
          icon={Users}
          items={teams}
          emptyText={
            <>
              Saat ini berstatus <strong className="text-[#111216]">Free Agent</strong> (belum
              terdaftar di roster tim).
            </>
          }
          manageHref={manageHref}
          manageLabel="+ Kelola Koneksi Tim"
          isOwner={isOwner}
          subtitleFn={() => "Roster Aktif"}
        />
        <RelationGroupBlock
          title={`Komunitas Naungan (${communities.length}/5)`}
          icon={Flame}
          items={communities}
          emptyText="Belum terhubung dengan komunitas esport regional."
          subtitleFn={() => "Komunitas Daerah"}
        />
        <RelationGroupBlock
          title={`Sekolah / Kampus (${institutions.length}/1)`}
          icon={GraduationCap}
          items={institutions}
          emptyText="Belum ada afiliasi sekolah atau perguruan tinggi."
          subtitleFn={(inst) =>
            inst.otherProfile.entityType === "school" ? "Ekskul Sekolah" : "UKM Kampus"
          }
        />
      </div>
    );
  }

  if (profile.entityType === "team") {
    const rosters = filterRelations("player", "anggota");
    const coaches = filterRelations("coach", "pelatih");
    const community = filterRelations("community", "naungan");
    const institution = filterRelations(undefined, "mewakili").filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );
    const basecamp = filterRelations("venue", "basecamp");

    return (
      <div className="flex flex-col gap-8">
        <RelationGroupBlock
          title={`Roster Atlet Aktif (${rosters.length}/7)`}
          icon={Gamepad2}
          items={rosters}
          emptyText="Belum ada atlet terdaftar di roster tim ini."
          manageHref={manageHref}
          manageLabel="+ Undang / Kelola Roster"
          isOwner={isOwner}
          subtitleFn={(r) => (r.otherProfile.ign ? `@${r.otherProfile.ign}` : "Atlet Roster")}
        />
        <RelationGroupBlock
          title={`Pelatih & Analis (${coaches.length}/5)`}
          icon={Award}
          items={coaches}
          emptyText="Belum ada pelatih terhubung dengan tim ini."
          subtitleFn={() => "Pelatih Tim"}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
          <RelationGroupBlock
            title="Komunitas Naungan"
            icon={Flame}
            items={community}
            emptyText="Tim Independen"
          />
          <RelationGroupBlock
            title="Institusi Diwakili"
            icon={GraduationCap}
            items={institution}
            emptyText="Klub Non-Akademik"
          />
          <RelationGroupBlock
            title="Basecamp Latihan"
            icon={Building2}
            items={basecamp}
            emptyText="Latihan Daring (Online)"
          />
        </div>
      </div>
    );
  }

  if (profile.entityType === "coach") {
    const teams = filterRelations("team", "pelatih");
    const institutions = allActive.filter(
      (r) =>
        r.otherProfile.entityType === "school" ||
        r.otherProfile.entityType === "campus" ||
        r.otherProfile.entityType === "community"
    );

    return (
      <div className="flex flex-col gap-8">
        <RelationGroupBlock
          title={`Tim yang Dilatih (${teams.length}/5)`}
          icon={Users}
          items={teams}
          emptyText="Belum terhubung dengan tim binaan aktif."
          manageHref={manageHref}
          manageLabel="+ Hubungkan Tim"
          isOwner={isOwner}
          subtitleFn={() => "Tim Binaan"}
        />
        <RelationGroupBlock
          title={`Pembinaan Sekolah / Kampus / Komunitas (${institutions.length}/3)`}
          icon={GraduationCap}
          items={institutions}
          emptyText="Belum ada afiliasi pembinaan lembaga pendidikan atau komunitas."
          subtitleFn={() => "Pembina Resmi"}
        />
      </div>
    );
  }

  if (profile.entityType === "community") {
    const teams = filterRelations("team", "naungan");
    const markas = filterRelations("venue", "markas");
    const partners = filterRelations(undefined, "kerja_sama").filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );
    const members = filterRelations("player", "anggota");

    return (
      <div className="flex flex-col gap-8">
        <RelationGroupBlock
          title={`Tim di Bawah Naungan (${teams.length})`}
          icon={Users}
          items={teams}
          emptyText="Belum ada tim terdaftar di bawah naungan komunitas ini."
          manageHref={manageHref}
          manageLabel="+ Kelola Naungan"
          isOwner={isOwner}
          subtitleFn={() => "Klub Naungan"}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <RelationGroupBlock
            title={`Markas Venue (${markas.length}/3)`}
            icon={Building2}
            items={markas}
            emptyText="Belum menentukan venue markas."
            subtitleFn={() => "Markas Komunitas"}
          />
          <RelationGroupBlock
            title={`Kemitraan Pendidikan (${partners.length}/5)`}
            icon={GraduationCap}
            items={partners}
            emptyText="Belum ada kemitraan sekolah atau kampus aktif."
            subtitleFn={() => "Mitra Pendidikan"}
          />
        </div>
        <RelationGroupBlock
          title={`Anggota Atlet Terhubung (${members.length})`}
          icon={Gamepad2}
          items={members.slice(0, 12)}
          emptyText="Belum ada atlet yang bergabung ke komunitas ini."
          subtitleFn={() => "Anggota Komunitas"}
        />
      </div>
    );
  }

  if (profile.entityType === "venue") {
    const basecamps = filterRelations("team", "basecamp");
    const communities = filterRelations("community", "markas");
    const schools = filterRelations(undefined, "tempat_latihan").filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );

    return (
      <div className="flex flex-col gap-8">
        <RelationGroupBlock
          title={`Tim Residen / Basecamp (${basecamps.length})`}
          icon={Users}
          items={basecamps}
          emptyText="Belum ada tim yang menetapkan venue ini sebagai basecamp."
          manageHref={manageHref}
          manageLabel="+ Kelola Kemitraan Venue"
          isOwner={isOwner}
          subtitleFn={() => "Tim Basecamp"}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <RelationGroupBlock
            title={`Markas Komunitas (${communities.length})`}
            icon={Flame}
            items={communities}
            emptyText="Belum ada komunitas yang bermarkas di venue ini."
            subtitleFn={() => "Komunitas Residen"}
          />
          <RelationGroupBlock
            title={`Mitra Latihan Sekolah & Kampus (${schools.length})`}
            icon={GraduationCap}
            items={schools}
            emptyText="Belum ada jadwal latihan institusi pendidikan terdaftar."
            subtitleFn={() => "Latihan Ekskul / UKM"}
          />
        </div>
      </div>
    );
  }

  if (profile.entityType === "organizer") {
    return (
      <div className="flex flex-col gap-8">
        <RelationGroupBlock
          title={`Jaringan Mitra Ekosistem (${allActive.length})`}
          icon={Users}
          items={allActive}
          emptyText="Belum ada mitra venue, komunitas, atau lembaga yang tertaut dengan Event Organizer ini."
          manageHref={manageHref}
          manageLabel="+ Kelola Mitra EO"
          isOwner={isOwner}
        />
      </div>
    );
  }

  // School & Campus
  const isSchool = profile.entityType === "school";
  const teams = filterRelations("team", "mewakili");
  const coaches = filterRelations("coach", "pembina");
  const venues = filterRelations("venue", "tempat_latihan");
  const studentMembers = filterRelations("player");

  return (
    <div className="flex flex-col gap-8">
      {isSchool && (
        <div className="border-l-[3px] border-[#8A6208] pl-4 py-1 flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#8A6208] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-[#4E5260] leading-relaxed">
            Perlindungan Data Pribadi (UU PDP No. 27/2022): Identitas pribadi siswa di bawah 18
            tahun dilindungi dan hanya ditampilkan dalam bentuk agregat atau persetujuan wali.
            Pelajar terdaftar:{" "}
            <strong className="text-[#111216] font-mono">{studentMembers.length} Siswa</strong>.
          </p>
        </div>
      )}

      <RelationGroupBlock
        title={`Tim Perwakilan (${teams.length})`}
        icon={Gamepad2}
        items={teams}
        emptyText="Belum ada tim kompetisi perwakilan terdaftar."
        manageHref={manageHref}
        manageLabel="+ Kelola Afiliasi"
        isOwner={isOwner}
        subtitleFn={() => (isSchool ? "Tim Ekskul" : "Tim UKM Kampus")}
      />

      {!isSchool && (
        <RelationGroupBlock
          title={`Anggota Mahasiswa UKM (${studentMembers.length})`}
          icon={Users}
          items={studentMembers.slice(0, 12)}
          emptyText="Belum ada mahasiswa terhubung ke UKM kampus ini."
          subtitleFn={() => "Mahasiswa Anggota"}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <RelationGroupBlock
          title={`Pelatih & Pembina (${coaches.length})`}
          icon={Award}
          items={coaches}
          emptyText="Belum ada pelatih atau pembina tertaut."
          subtitleFn={() => "Pembina Resmi"}
        />
        <RelationGroupBlock
          title={`Venue Latihan Mitra (${venues.length})`}
          icon={Building2}
          items={venues}
          emptyText="Latihan dilaksanakan di fasilitas internal institusi."
          subtitleFn={() => "Tempat Latihan Rekanan"}
        />
      </div>
    </div>
  );
}

export function EditorialAchievementsList({
  achievements,
  emptyLabel = "Belum ada prestasi tervalidasi yang tercatat.",
}: {
  achievements: NonNullable<UnifiedProfileDetail["achievements"]>;
  emptyLabel?: string;
}) {
  if (!achievements || achievements.length === 0) {
    return (
      <div className="py-10 border-y border-[#111216]/14 text-sm text-[#4E5260]">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#111216]/14 border-y border-[#111216]/14">
      {achievements.map((ach) => (
        <div
          key={ach.id}
          className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <Trophy className="w-5 h-5 text-[#8A6208] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-heading text-xl font-black uppercase text-[#111216] truncate">
                {ach.title}
              </div>
              <div className="text-xs font-mono text-[#4E5260] mt-0.5">
                {ach.eventName} / {ach.placement} ({ach.year})
              </div>
            </div>
          </div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#B80D3B] shrink-0">
            {ach.level}
          </span>
        </div>
      ))}
    </div>
  );
}
