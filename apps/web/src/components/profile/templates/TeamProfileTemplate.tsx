"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Layers,
  Plus,
  Users,
  ShieldCheck,
  Gauge,
  ArrowUpRight,
  Info,
} from "lucide-react";
import type {
  SiblingTeamDivisionItem,
  UnifiedProfileDetail,
} from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
  EditorialAchievementsList,
} from "@/components/profile/ProfileViewLayout";
import { AddTeamDivisionModal } from "@/components/team/AddTeamDivisionModal";

export function TeamProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("roster");
  const [addDivisionOpen, setAddDivisionOpen] = useState<boolean>(false);

  const { attributes, achievements = [] } = profile;
  const isRecruiting = Boolean(attributes.is_recruiting);
  const teamTag = attributes.team_tag || "TIM";
  const foundedYear = attributes.founded_year || null;
  const homebase = attributes.homebase || profile.regionName;
  const gameName = profile.mainGameName || attributes.game_division || "Esport";
  const gameShort = profile.mainGameShort || profile.divisionLabel || gameName;
  const currentOvr = profile.rating?.ovr ?? 58;

  const rosterMembers = (profile.groupedRelations?.anggota || []).filter(
    (r) => r.otherProfile.entityType === "player"
  );
  const rosterCount = rosterMembers.length;
  const maxQuota = 7;

  const rawSiblings: SiblingTeamDivisionItem[] =
    profile.siblingDivisions && profile.siblingDivisions.length > 0
      ? profile.siblingDivisions
      : [
          {
            id: profile.id,
            slug: profile.slug,
            displayName: profile.displayName,
            mainGameId: profile.mainGameId || null,
            mainGameName: gameName,
            mainGameShort: gameShort,
            divisionLabel: profile.divisionLabel || gameShort,
            esportId: profile.esportId,
            ovrScore: currentOvr,
            rosterCount,
            verificationStatus: profile.verificationStatus,
            rarityTier: profile.rarityTier,
          },
        ];

  const showDivisionBar = rawSiblings.length > 1 || Boolean(profile.isOwner);

  return (
    <>
      <ProfileViewLayout
        profile={profile}
        entityBadge={`[${teamTag}] Tim / Divisi ${gameShort}`}
        title={profile.displayName}
        subtitle={
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <span className="px-2 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/50 text-[#FF8CA8] font-bold">
              Divisi {gameName}
            </span>
            <span className="text-white/25">/</span>
            <span>Homebase: {homebase}</span>
            {foundedYear && (
              <>
                <span className="text-white/25">/</span>
                <span>Berdiri {foundedYear}</span>
              </>
            )}
          </div>
        }
        statusNote={
          <span
            className={`px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold border ${
              isRecruiting
                ? "bg-[#2BB673]/15 border-[#2BB673]/40 text-[#2BB673]"
                : "bg-[#1C1F29] border-white/14 text-[#A8ABB6]"
            }`}
          >
            {isRecruiting ? "Rekrutmen Terbuka" : "Roster Aktif"}
          </span>
        }
        heroBio={profile.bio || undefined}
        heroMetrics={[
          { label: "Divisi Game", value: gameName },
          { label: `OVR Divisi ${gameShort}`, value: currentOvr, accent: "gold" },
          { label: "Kuota Roster", value: `${rosterCount}/${maxQuota}`, accent: "crimson" },
          { label: "Wilayah", value: profile.regionName || "Sumbar" },
        ]}
        tabs={[
          { id: "roster", label: `Roster & Ekosistem (${rosterCount}/${maxQuota})` },
          { id: "achievements", label: `Prestasi (${achievements.length})` },
          { id: "about", label: "Tentang Tim" },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        {/* Divisi Game Klub Switcher & Independence Clarity Bar */}
        {showDivisionBar && (
          <section
            aria-label="Divisi Game Klub"
            className="mb-10 pb-8 border-b-2 border-[#111216]/15"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B] inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Divisi Game Klub ({rawSiblings.length} Divisi Aktif)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#111216] text-[#F7F6F2] font-mono text-[10px] font-bold uppercase tracking-wider">
                    Rating OVR &amp; Roster Khusus Divisi {gameName}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4E5260] mt-1.5 leading-relaxed max-w-3xl">
                  Setiap divisi game dalam klub{" "}
                  <strong className="text-[#111216]">{profile.displayName}</strong> memiliki
                  Kartu Marawa, susunan roster atlet, dan rating ESBR OVR masing-masing yang
                  tidak tergabung lintas divisi.
                </p>
              </div>

              {profile.isOwner && (
                <button
                  type="button"
                  onClick={() => setAddDivisionOpen(true)}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 self-start md:self-auto transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Divisi Game</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {rawSiblings.map((div) => {
                const isCurrent = div.id === profile.id;
                const displayOvr = isCurrent ? currentOvr : div.ovrScore;
                const displayRoster = isCurrent ? rosterCount : div.rosterCount;

                return (
                  <Link
                    key={div.id}
                    href={`/team/${div.slug}`}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`group p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      isCurrent
                        ? "bg-[#0B0C10] border-[#D91147] text-[#F7F6F2] shadow-md"
                        : "bg-[#FAF8F3] border-[#111216]/16 hover:border-[#B80D3B] text-[#111216]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                              isCurrent
                                ? "bg-[#D91147] text-white"
                                : "bg-[#111216] text-[#F7F6F2]"
                            }`}
                          >
                            {div.mainGameShort}
                          </span>
                          {div.verificationStatus === "verified" && (
                            <ShieldCheck
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCurrent ? "text-[#D8A93A]" : "text-[#8A6208]"
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          {isCurrent && (
                            <span className="font-mono text-[10px] font-bold uppercase text-[#34D399]">
                              Sedang Dibuka
                            </span>
                          )}
                        </div>
                        <h3
                          className={`font-heading text-lg font-black uppercase mt-1.5 truncate ${
                            isCurrent
                              ? "text-[#F7F6F2]"
                              : "text-[#111216] group-hover:text-[#B80D3B]"
                          }`}
                        >
                          {div.mainGameName}
                        </h3>
                        <span
                          className={`text-[11px] font-mono block truncate ${
                            isCurrent ? "text-[#A8ABB6]" : "text-[#4E5260]"
                          }`}
                        >
                          {div.esportId}
                        </span>
                      </div>

                      {!isCurrent && (
                        <ArrowUpRight
                          className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] shrink-0 mt-1 transition-colors"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div
                      className={`pt-2.5 border-t flex items-center justify-between gap-3 font-mono text-xs ${
                        isCurrent ? "border-white/12" : "border-[#111216]/12"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-bold tabular-nums">
                        <Gauge
                          className={`w-3.5 h-3.5 ${
                            isCurrent ? "text-[#D8A93A]" : "text-[#8A6208]"
                          }`}
                          aria-hidden="true"
                        />
                        <span>OVR {displayOvr}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 tabular-nums ${
                          isCurrent ? "text-[#E5E7EB]" : "text-[#4E5260]"
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Roster {displayRoster}/{maxQuota}
                        </span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Single-division non-owner clarity strip */}
        {!showDivisionBar && (
          <div className="mb-8 px-4 py-3 rounded-lg bg-[#FAF8F3] border border-[#111216]/14 flex items-center gap-2.5 text-xs text-[#4E5260]">
            <Info className="w-4 h-4 text-[#B80D3B] shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-[#111216]">
                Rating OVR &amp; Roster Khusus Divisi {gameName}:
              </strong>{" "}
              Hanya atlet dan pelatih cabang {gameName} yang dapat terhubung ke roster divisi ini.
            </span>
          </div>
        )}

        {activeTab === "roster" && (
          <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
        )}

        {activeTab === "achievements" && (
          <EditorialAchievementsList
            achievements={achievements}
            emptyLabel="Belum ada gelar juara tervalidasi untuk divisi ini."
          />
        )}

        {activeTab === "about" && (
          <div className="flex flex-col gap-8">
            <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed max-w-3xl">
              {profile.bio ||
                "Organisasi esport kompetitif Sumatera Barat yang terdaftar di ekosistem ESPORT SUMBAR."}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#111216]/14 border-y border-[#111216]/14 py-5">
              <div className="pb-4 sm:pb-0 sm:pr-5">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">Wilayah</span>
                <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                  {profile.regionName}
                </span>
              </div>
              <div className="py-4 sm:py-0 sm:px-5">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">
                  Tahun Berdiri
                </span>
                <span className="font-heading text-xl font-black text-[#111216] mt-1 block tabular-nums">
                  {foundedYear || "-"}
                </span>
              </div>
              <div className="py-4 sm:py-0 sm:px-5">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">
                  Divisi Game
                </span>
                <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                  {gameName}
                </span>
              </div>
              <div className="pt-4 sm:pt-0 sm:pl-5">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">
                  Rating &amp; Roster Divisi
                </span>
                <span className="font-heading text-xl font-black text-[#8A6208] mt-1 block tabular-nums">
                  OVR {currentOvr} / {rosterCount}/{maxQuota} Atlet
                </span>
              </div>
            </div>
          </div>
        )}
      </ProfileViewLayout>

      {profile.isOwner && (
        <AddTeamDivisionModal
          isOpen={addDivisionOpen}
          onClose={() => setAddDivisionOpen(false)}
          sourceTeamProfileId={profile.id}
          teamDisplayName={profile.displayName}
          existingDivisions={rawSiblings.map((d) => ({
            id: d.id,
            mainGameId: d.mainGameId,
            mainGameName: d.mainGameName,
            mainGameShort: d.mainGameShort,
            slug: d.slug,
          }))}
          onCreated={() => {
            router.refresh();
          }}
        />
      )}
    </>
  );
}
