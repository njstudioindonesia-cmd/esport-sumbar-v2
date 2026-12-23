"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  Gamepad2,
  Building2,
  GraduationCap,
  Flame,
  Award,
  ShieldCheck,
  ArrowRight,
  Lock,
  Sparkles,
} from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { ActiveRelationItem } from "@/lib/services/relations";
import type { EntityType } from "@/lib/supabase/database.types";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

interface ProfileEcosystemSectionProps {
  profile: UnifiedProfileDetail;
  isOwner?: boolean;
}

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

export function ProfileEcosystemSection({
  profile,
  isOwner = false,
}: ProfileEcosystemSectionProps) {
  const grouped = profile.groupedRelations || {};
  const allActive: ActiveRelationItem[] = Object.values(grouped).flat();

  const filterRelations = (targetEntityType?: EntityType, relationType?: string) => {
    return allActive.filter((item) => {
      const matchEntity = !targetEntityType || item.otherProfile.entityType === targetEntityType;
      const matchType = !relationType || item.relationType === relationType;
      return matchEntity && matchType;
    });
  };

  const getProfileUrl = (other: ActiveRelationItem["otherProfile"]) => {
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
      default:
        return `/profile/${other.slug}`;
    }
  };

  const renderRelationCard = (item: ActiveRelationItem, subtitleCustom?: string) => {
    const other = item.otherProfile;
    const url = getProfileUrl(other);
    const specialMeta = other.specialCardType ? getSpecialCardMeta(other.specialCardType) : null;

    return (
      <Link
        key={item.id}
        href={url}
        className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456] hover:border-[#D91147]/60 transition-colors flex items-center justify-between group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#05051A] border border-white/10 shrink-0">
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
              <span className="font-heading font-bold text-sm text-white group-hover:text-[#FF4D79] transition-colors truncate">
                {other.displayName}
              </span>
              {other.verificationStatus === "verified" && (
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              )}
              {specialMeta && (
                <span
                  title={other.specialCardLabel || specialMeta.name}
                  className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded font-mono text-[9px] font-extrabold uppercase border shrink-0"
                  style={{
                    borderColor: `${specialMeta.primaryAccent}85`,
                    color: specialMeta.primaryAccent,
                    backgroundColor: `${specialMeta.primaryAccent}1A`,
                  }}
                >
                  <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  <span>{specialMeta.shortLabel}</span>
                </span>
              )}
            </div>
            <div className="text-xs font-mono text-[#8E97B4] truncate">
              {subtitleCustom || (other.ign ? `@${other.ign}` : other.esportId)}
            </div>
            <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#0C0C26] border border-[#242456] text-[11px] font-mono text-[#C8CEEA]">
              {ENTITY_LABEL[other.entityType] || other.entityType} •{" "}
              {item.relationType.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        <ArrowRight className="w-4 h-4 text-[#8E97B4] group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
      </Link>
    );
  };

  const manageHref = `/me/ecosystem?profile=${profile.id}`;

  // 1. ATLET (PLAYER)
  if (profile.entityType === "player") {
    const teams = filterRelations("team");
    const communities = filterRelations("community");
    const institutions = allActive.filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );

    return (
      <div className="flex flex-col gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF4D79]" />
              <span>Klub &amp; Tim ({teams.length}/3)</span>
            </h3>
            {isOwner && (
              <Link href={manageHref} className="text-xs font-semibold text-[#FF4D79] hover:underline">
                + Kelola Koneksi Tim
              </Link>
            )}
          </div>
          {teams.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teams.map((t) => renderRelationCard(t, "Roster Aktif"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Saat ini berstatus <strong className="text-white">Free Agent</strong> (belum terdaftar di
              roster tim).
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <Flame className="w-4 h-4 text-[#FF4D79]" />
            <span>Komunitas Naungan ({communities.length}/5)</span>
          </h3>
          {communities.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {communities.map((c) => renderRelationCard(c, "Komunitas Daerah"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum terhubung dengan komunitas esport regional.
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <GraduationCap className="w-4 h-4 text-[#FF4D79]" />
            <span>Sekolah / Kampus ({institutions.length}/1)</span>
          </h3>
          {institutions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {institutions.map((inst) =>
                renderRelationCard(
                  inst,
                  inst.otherProfile.entityType === "school" ? "Ekskul Sekolah" : "UKM Kampus"
                )
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada afiliasi sekolah atau perguruan tinggi.
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. TIM (TEAM)
  if (profile.entityType === "team") {
    const rosters = filterRelations("player", "anggota");
    const coaches = filterRelations("coach", "pelatih");
    const community = filterRelations("community", "naungan");
    const institution = filterRelations(undefined, "mewakili").filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );
    const basecamp = filterRelations("venue", "basecamp");

    return (
      <div className="flex flex-col gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-[#FF4D79]" />
              <span>Roster Atlet Aktif ({rosters.length}/7)</span>
            </h3>
            {isOwner && (
              <Link href={manageHref} className="text-xs font-semibold text-[#FF4D79] hover:underline">
                + Undang / Kelola Roster
              </Link>
            )}
          </div>
          {rosters.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rosters.map((r) => renderRelationCard(r, r.otherProfile.ign ? `@${r.otherProfile.ign}` : "Atlet Roster"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada atlet terdaftar di roster tim ini.
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-[#FF4D79]" />
            <span>Pelatih &amp; Analis ({coaches.length}/5)</span>
          </h3>
          {coaches.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {coaches.map((c) => renderRelationCard(c, "Pelatih Tim"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada pelatih terhubung dengan tim ini.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] uppercase block mb-2">
              Komunitas Naungan
            </span>
            {community.length > 0 ? (
              <div className="flex flex-col gap-2">{community.map((c) => renderRelationCard(c))}</div>
            ) : (
              <span className="text-xs text-[#8E97B4]">Tim Independen</span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] uppercase block mb-2">
              Institusi Diwakili
            </span>
            {institution.length > 0 ? (
              <div className="flex flex-col gap-2">
                {institution.map((inst) => renderRelationCard(inst))}
              </div>
            ) : (
              <span className="text-xs text-[#8E97B4]">Klub Non-Akademik</span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
            <span className="text-xs font-mono text-[#8E97B4] uppercase block mb-2">
              Basecamp Latihan
            </span>
            {basecamp.length > 0 ? (
              <div className="flex flex-col gap-2">{basecamp.map((b) => renderRelationCard(b))}</div>
            ) : (
              <span className="text-xs text-[#8E97B4]">Latihan Daring (Online)</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. PELATIH (COACH)
  if (profile.entityType === "coach") {
    const teams = filterRelations("team", "pelatih");
    const institutions = allActive.filter(
      (r) =>
        r.otherProfile.entityType === "school" ||
        r.otherProfile.entityType === "campus" ||
        r.otherProfile.entityType === "community"
    );

    return (
      <div className="flex flex-col gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF4D79]" />
              <span>Tim yang Dilatih ({teams.length}/5)</span>
            </h3>
            {isOwner && (
              <Link href={manageHref} className="text-xs font-semibold text-[#FF4D79] hover:underline">
                + Hubungkan Tim
              </Link>
            )}
          </div>
          {teams.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teams.map((t) => renderRelationCard(t, "Tim Binaan"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum terhubung dengan tim binaan aktif.
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <GraduationCap className="w-4 h-4 text-[#FF4D79]" />
            <span>Pembinaan Sekolah / Kampus / Komunitas ({institutions.length}/3)</span>
          </h3>
          {institutions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {institutions.map((i) => renderRelationCard(i, "Pembina Resmi"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada afiliasi pembinaan lembaga pendidikan.
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. KOMUNITAS (COMMUNITY)
  if (profile.entityType === "community") {
    const teams = filterRelations("team", "naungan");
    const markas = filterRelations("venue", "markas");
    const partners = filterRelations(undefined, "kerja_sama").filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );
    const members = filterRelations("player", "anggota");

    return (
      <div className="flex flex-col gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF4D79]" />
              <span>Tim di Bawah Naungan ({teams.length})</span>
            </h3>
            {isOwner && (
              <Link href={manageHref} className="text-xs font-semibold text-[#FF4D79] hover:underline">
                + Kelola Naungan
              </Link>
            )}
          </div>
          {teams.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teams.map((t) => renderRelationCard(t, "Klub Naungan"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada tim terdaftar di bawah naungan komunitas ini.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
              <Building2 className="w-4 h-4 text-[#FF4D79]" />
              <span>Markas Venue ({markas.length}/3)</span>
            </h3>
            {markas.length > 0 ? (
              <div className="flex flex-col gap-2">
                {markas.map((m) => renderRelationCard(m, "Markas Komunitas"))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
                Belum menentukan venue markas.
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
              <GraduationCap className="w-4 h-4 text-[#FF4D79]" />
              <span>Kemitraan Pendidikan ({partners.length}/5)</span>
            </h3>
            {partners.length > 0 ? (
              <div className="flex flex-col gap-2">
                {partners.map((p) => renderRelationCard(p, "Mitra Pendidikan"))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
                Belum ada kemitraan sekolah atau kampus aktif.
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <Gamepad2 className="w-4 h-4 text-[#FF4D79]" />
            <span>Anggota Atlet Terhubung ({members.length})</span>
          </h3>
          {members.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {members.slice(0, 12).map((m) => renderRelationCard(m, "Anggota Komunitas"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada atlet yang bergabung ke komunitas ini.
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. VENUE
  if (profile.entityType === "venue") {
    const basecamps = filterRelations("team", "basecamp");
    const communities = filterRelations("community", "markas");
    const schools = filterRelations(undefined, "tempat_latihan").filter(
      (r) => r.otherProfile.entityType === "school" || r.otherProfile.entityType === "campus"
    );

    return (
      <div className="flex flex-col gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF4D79]" />
              <span>Tim Residen / Basecamp ({basecamps.length})</span>
            </h3>
            {isOwner && (
              <Link href={manageHref} className="text-xs font-semibold text-[#FF4D79] hover:underline">
                + Kelola Kemitraan Venue
              </Link>
            )}
          </div>
          {basecamps.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {basecamps.map((b) => renderRelationCard(b, "Tim Basecamp"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada tim yang menetapkan venue ini sebagai basecamp.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
              <Flame className="w-4 h-4 text-[#FF4D79]" />
              <span>Markas Komunitas ({communities.length})</span>
            </h3>
            {communities.length > 0 ? (
              <div className="flex flex-col gap-2">
                {communities.map((c) => renderRelationCard(c, "Komunitas Residen"))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
                Belum ada komunitas yang bermarkas di venue ini.
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
              <GraduationCap className="w-4 h-4 text-[#FF4D79]" />
              <span>Mitra Latihan Sekolah &amp; Kampus ({schools.length})</span>
            </h3>
            {schools.length > 0 ? (
              <div className="flex flex-col gap-2">
                {schools.map((s) => renderRelationCard(s, "Latihan Ekskul / UKM"))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
                Belum ada jadwal latihan institusi pendidikan terdaftar.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 6 & 7. KAMPUS & SEKOLAH
  const isSchool = profile.entityType === "school";
  const teams = filterRelations("team", "mewakili");
  const coaches = filterRelations("coach", "pembina");
  const venues = filterRelations("venue", "tempat_latihan");
  const studentMembers = filterRelations("player");

  return (
    <div className="flex flex-col gap-6">
      {isSchool && (
        <div className="p-4 rounded-xl bg-[#14143A] border border-[#D4AF37]/30 flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
          <p className="text-xs text-[#C8CEEA] leading-relaxed">
            Perlindungan Data Pribadi (UU PDP No. 27/2022): Identitas pribadi siswa di bawah 18 tahun
            dilindungi dan hanya ditampilkan dalam bentuk agregat atau persetujuan wali. Pelajar
            terdaftar:{" "}
            <strong className="text-white font-mono">{studentMembers.length} Siswa</strong>.
          </p>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-[#FF4D79]" />
            <span>Tim Perwakilan ({teams.length})</span>
          </h3>
          {isOwner && (
            <Link href={manageHref} className="text-xs font-semibold text-[#FF4D79] hover:underline">
              + Kelola Afiliasi
            </Link>
          )}
        </div>
        {teams.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teams.map((t) => renderRelationCard(t, isSchool ? "Tim Ekskul" : "Tim UKM Kampus"))}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
            Belum ada tim kompetisi perwakilan terdaftar.
          </div>
        )}
      </div>

      {!isSchool && (
        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[#FF4D79]" />
            <span>Anggota Mahasiswa UKM ({studentMembers.length})</span>
          </h3>
          {studentMembers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {studentMembers.slice(0, 12).map((m) => renderRelationCard(m, "Mahasiswa Anggota"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada mahasiswa terhubung ke UKM kampus ini.
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-[#FF4D79]" />
            <span>Pelatih &amp; Pembina ({coaches.length})</span>
          </h3>
          {coaches.length > 0 ? (
            <div className="flex flex-col gap-2">
              {coaches.map((c) => renderRelationCard(c, "Pembina Resmi"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Belum ada pelatih atau pembina tertaut.
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-heading font-bold uppercase tracking-wide text-white flex items-center gap-2 mb-3">
            <Building2 className="w-4 h-4 text-[#FF4D79]" />
            <span>Venue Latihan Mitra ({venues.length})</span>
          </h3>
          {venues.length > 0 ? (
            <div className="flex flex-col gap-2">
              {venues.map((v) => renderRelationCard(v, "Tempat Latihan Rekanan"))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-xs text-[#8E97B4]">
              Latihan dilaksanakan di fasilitas internal institusi.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
