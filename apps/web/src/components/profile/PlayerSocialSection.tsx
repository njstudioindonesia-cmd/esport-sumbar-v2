"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  UserPlus,
  UserCheck,
  Users,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Sparkles,
} from "lucide-react";
import type { ProfileSocialSnapshot, SocialPersonItem } from "@/types/social";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "EO",
  user: "Anggota",
};

function getPersonHref(person: SocialPersonItem): string | null {
  if (!person.slug) return null;
  const type = person.entityType || "player";
  if (
    ["player", "coach", "team", "community", "venue", "campus", "school", "organizer"].includes(
      type
    )
  ) {
    return `/${type}/${person.slug}`;
  }
  return null;
}

export interface PlayerSocialActionButtonsProps {
  profileSlug: string;
  isOwner: boolean;
  snapshot: ProfileSocialSnapshot;
  busyAction: "like" | "connect" | null;
  feedback: string | null;
  onToggleLike: () => void;
  onToggleConnect: () => void;
  onOpenSocialTab: () => void;
}

export function PlayerSocialActionButtons({
  isOwner,
  snapshot,
  busyAction,
  feedback,
  onToggleLike,
  onToggleConnect,
  onOpenSocialTab,
}: PlayerSocialActionButtonsProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {!isOwner ? (
          <>
            {/* 1-Click Direct Player Connection Button */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={onToggleConnect}
              aria-pressed={snapshot.viewerIsConnected}
              className={`min-h-[44px] px-4 py-2 rounded-lg font-bold text-xs inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                snapshot.viewerIsConnected
                  ? "bg-[#2BB673]/18 border border-[#2BB673]/50 text-[#6EE7B7] hover:bg-[#2BB673]/28"
                  : "bg-[#D91147] hover:bg-[#B80D3B] text-white border border-transparent"
              }`}
            >
              {busyAction === "connect" ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : snapshot.viewerIsConnected ? (
                <UserCheck className="w-4 h-4" aria-hidden="true" />
              ) : (
                <UserPlus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {snapshot.viewerIsConnected
                  ? snapshot.isMutual
                    ? "Saling Terkoneksi"
                    : "Terhubung"
                  : "Tambah Koneksi"}
              </span>
            </button>

            {/* 1-Click Public Profile Like Button */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={onToggleLike}
              aria-pressed={snapshot.viewerHasLiked}
              className={`min-h-[44px] px-4 py-2 rounded-lg font-bold text-xs inline-flex items-center gap-2 border transition-all cursor-pointer disabled:opacity-60 ${
                snapshot.viewerHasLiked
                  ? "bg-[#D91147]/20 border-[#D91147]/65 text-[#FF85A5] hover:bg-[#D91147]/30"
                  : "bg-[#14161D] border-white/18 text-[#F7F6F2] hover:border-[#D91147]/60 hover:text-white"
              }`}
            >
              {busyAction === "like" ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Heart
                  className={`w-4 h-4 ${
                    snapshot.viewerHasLiked ? "fill-[#FF4D79] text-[#FF4D79]" : "text-[#FF4D79]"
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>{snapshot.viewerHasLiked ? "Disukai" : "Suka Profil"}</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[11px] tabular-nums">
                {snapshot.likesCount.toLocaleString("id-ID")}
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenSocialTab}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#14161D] border border-white/16 hover:border-[#D8A93A]/60 text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
              <span>{snapshot.followersCount + snapshot.followingCount} Koneksi</span>
            </span>
            <span className="text-white/25">/</span>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#FF4D79] fill-[#FF4D79]" aria-hidden="true" />
              <span>{snapshot.likesCount} Suka</span>
            </span>
          </button>
        )}
      </div>

      {feedback && (
        <p role="status" className="text-[11px] font-mono text-[#FDE68A]">
          {feedback}
        </p>
      )}
    </div>
  );
}

function SocialPersonRow({ person }: { person: SocialPersonItem }) {
  const href = getPersonHref(person);
  const label = ENTITY_LABELS[person.entityType] || person.entityType;
  const specialMeta = person.specialCardType ? getSpecialCardMeta(person.specialCardType) : null;
  const content = (
    <div className="py-3.5 px-2 -mx-2 flex items-center justify-between gap-3 hover:bg-[#111216]/[0.035] transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-md overflow-hidden bg-[#13151C] shrink-0">
          {person.avatarUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={person.avatarUrl}
              alt={person.ign || person.displayName}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          ) : (
            <InitialsAvatar
              name={person.ign || person.displayName}
              entityType={(person.entityType as any) || "player"}
              size="full"
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-heading text-lg font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors truncate">
              {person.ign || person.displayName}
            </span>
            {person.verificationStatus === "verified" && (
              <ShieldCheck className="w-4 h-4 text-[#8A6208] shrink-0" aria-hidden="true" />
            )}
            {specialMeta && (
              <span
                title={person.specialCardLabel || specialMeta.name}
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
            {person.isMutual && (
              <span className="px-1.5 py-0.5 rounded-sm bg-[#2BB673]/15 border border-[#2BB673]/40 font-mono text-[9px] font-bold uppercase text-[#146C43]">
                Saling Terkoneksi
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-[#4E5260]">
            <span>{person.displayName}</span>
            <span>/</span>
            <span className="uppercase font-semibold text-[#8A6208]">{label}</span>
            <span>/</span>
            <span>{person.gameShort}</span>
            <span>/</span>
            <span>{person.regionName}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {person.entityType === "player" && (
          <span className="font-heading text-xl font-black text-[#111216] tabular-nums">
            {person.ovr}
          </span>
        )}
        {href && (
          <ArrowRight
            className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all"
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="group block">
        {content}
      </Link>
    );
  }
  return <div>{content}</div>;
}

export function PlayerSocialDirectoryPanel({
  playerName,
  snapshot,
}: {
  playerName: string;
  snapshot: ProfileSocialSnapshot;
}) {
  const [subTab, setSubTab] = useState<"connections" | "likes">("connections");

  return (
    <div className="flex flex-col gap-8">
      {/* Open Divided Summary Strip (Warm Editorial Stone) */}
      <div className="grid grid-cols-3 divide-x divide-[#111216]/14 border-y border-[#111216]/14 py-5">
        <div className="pr-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#4E5260] block">
            Terkoneksi Oleh
          </span>
          <span className="font-heading text-3xl sm:text-4xl font-black text-[#111216] tabular-nums mt-0.5 block">
            {snapshot.followersCount.toLocaleString("id-ID")}
          </span>
        </div>
        <div className="px-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#4E5260] block">
            Terhubung Dengan
          </span>
          <span className="font-heading text-3xl sm:text-4xl font-black text-[#8A6208] tabular-nums mt-0.5 block">
            {snapshot.followingCount.toLocaleString("id-ID")}
          </span>
        </div>
        <div className="pl-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#4E5260] block">
            Total Like Profil
          </span>
          <span className="font-heading text-3xl sm:text-4xl font-black text-[#B80D3B] tabular-nums mt-0.5 block">
            {snapshot.likesCount.toLocaleString("id-ID")}
          </span>
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setSubTab("connections")}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === "connections"
              ? "bg-[#111216] text-[#F7F6F2]"
              : "bg-transparent border border-[#111216]/20 text-[#111216] hover:border-[#111216]/50"
          }`}
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>
            Daftar Koneksi Pertemanan ({snapshot.followersCount + snapshot.followingCount})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("likes")}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === "likes"
              ? "bg-[#B80D3B] text-white"
              : "bg-transparent border border-[#111216]/20 text-[#111216] hover:border-[#B80D3B]/60"
          }`}
        >
          <Heart className="w-4 h-4" aria-hidden="true" />
          <span>Pemberi Like ({snapshot.likesCount})</span>
        </button>
      </div>

      {subTab === "connections" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Column 1: Following (Who this player connected with) */}
          <div>
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#111216] mb-1">
              <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#8A6208]" aria-hidden="true" />
                <span>Terhubung Dengan ({snapshot.followingCount})</span>
              </h3>
            </div>
            {snapshot.following.length > 0 ? (
              <div className="divide-y divide-[#111216]/12">
                {snapshot.following.map((person) => (
                  <SocialPersonRow key={`fg-${person.profileId || person.accountId}`} person={person} />
                ))}
              </div>
            ) : (
              <p className="py-6 text-sm text-[#4E5260]">
                {playerName} belum terhubung ke profil player lain.
              </p>
            )}
          </div>

          {/* Column 2: Followers (Who connected with this player) */}
          <div>
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#111216] mb-1">
              <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#B80D3B]" aria-hidden="true" />
                <span>Terkoneksi Oleh ({snapshot.followersCount})</span>
              </h3>
            </div>
            {snapshot.followers.length > 0 ? (
              <div className="divide-y divide-[#111216]/12">
                {snapshot.followers.map((person) => (
                  <SocialPersonRow key={`fr-${person.profileId || person.accountId}`} person={person} />
                ))}
              </div>
            ) : (
              <p className="py-6 text-sm text-[#4E5260]">
                Belum ada player yang terhubung dengan {playerName}. Jadilah koneksi pertama!
              </p>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between pb-3 border-b-2 border-[#B80D3B] mb-1">
            <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216] flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#B80D3B] fill-[#B80D3B]" aria-hidden="true" />
              <span>Disukai Oleh ({snapshot.likesCount})</span>
            </h3>
          </div>
          {snapshot.likers.length > 0 ? (
            <div className="divide-y divide-[#111216]/12">
              {snapshot.likers.map((person) => (
                <SocialPersonRow key={`lk-${person.accountId}`} person={person} />
              ))}
            </div>
          ) : (
            <p className="py-6 text-sm text-[#4E5260]">
              Belum ada yang menyukai profil {playerName}. Klik tombol Suka Profil di atas untuk memberi apresiasi!
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function usePlayerSocialState(
  profileId: string,
  profileSlug: string,
  initialSnapshot: ProfileSocialSnapshot
) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<ProfileSocialSnapshot>(initialSnapshot);
  const [busyAction, setBusyAction] = useState<"like" | "connect" | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Live non-blocking hydration so logged-in viewer state (viewerHasLiked / viewerIsConnected)
  // is always fresh even behind PPR edge caching
  useEffect(() => {
    if (!profileId || typeof window === "undefined") return;
    let cancelled = false;
    const controller = new AbortController();
    fetch(`/api/profiles/${profileId}/social`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.success && json.snapshot) {
          setSnapshot(json.snapshot);
        }
      })
      .catch(() => {
        // Keep initial SSR snapshot gracefully
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [profileId]);

  const performToggle = async (action: "toggle_like" | "toggle_connect") => {
    const kind = action === "toggle_like" ? "like" : "connect";
    const prev = snapshot;

    // Instant optimistic UI update (< 30ms feedback)
    setFeedback(null);
    setBusyAction(kind);
    if (action === "toggle_like") {
      const nextLiked = !prev.viewerHasLiked;
      setSnapshot({
        ...prev,
        viewerHasLiked: nextLiked,
        likesCount: Math.max(0, prev.likesCount + (nextLiked ? 1 : -1)),
      });
    } else {
      const nextConn = !prev.viewerIsConnected;
      setSnapshot({
        ...prev,
        viewerIsConnected: nextConn,
        followersCount: Math.max(0, prev.followersCount + (nextConn ? 1 : -1)),
      });
    }

    try {
      const res = await fetch(`/api/profiles/${profileId}/social`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || json.requireLogin) {
        setSnapshot(prev);
        router.push(`/login?redirect=${encodeURIComponent(`/player/${profileSlug}`)}`);
        return;
      }

      if (!res.ok || !json.success) {
        setSnapshot(prev);
        setFeedback(json.error || "Gagal memproses aksi sosial.");
        return;
      }

      if (json.snapshot) {
        setSnapshot(json.snapshot);
      }
      setFeedback(
        action === "toggle_like"
          ? json.active
            ? "Profil disukai."
            : "Like dihapus."
          : json.active
          ? "Anda sekarang terhubung dengan player ini."
          : "Koneksi pertemanan dilepas."
      );
    } catch {
      setSnapshot(prev);
      setFeedback("Koneksi jaringan bermasalah. Silakan coba lagi.");
    } finally {
      setBusyAction(null);
    }
  };

  return {
    snapshot,
    busyAction,
    feedback,
    toggleLike: () => performToggle("toggle_like"),
    toggleConnect: () => performToggle("toggle_connect"),
  };
}
