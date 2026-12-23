"use client";

import React from "react";
import {
  type UnifiedCardData,
  type CardEntityType,
  type CardRarity,
  type CardVerification,
  type CardSize,
} from "@esport-sumbar/contracts";
import { Card, StatusBadge, RarityMaterialTag } from "@esport-sumbar/ui";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import { Gamepad2, MapPin, Sparkles } from "lucide-react";

export interface AdminCardPreviewProps {
  type: CardEntityType;
  rarity?: CardRarity;
  verification?: CardVerification;
  data: UnifiedCardData;
  size?: CardSize;
}

export function AdminCardPreview({
  type,
  rarity = "standard",
  verification = "unverified",
  data,
}: AdminCardPreviewProps) {
  const tierKey =
    rarity === "diamond"
      ? "legend"
      : rarity === "gold"
      ? "elite"
      : rarity === "silver"
      ? "contender"
      : "rookie";

  const specialMeta = data.specialCardType ? getSpecialCardMeta(data.specialCardType) : null;
  const isPortraitEntity = type === "player" || type === "coach";
  const displayTitle = data.ign || data.name || "PROFIL";

  return (
    <Card className="w-full overflow-hidden bg-[#0A0A24] border-white/10 p-5 flex flex-col gap-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold font-mono tracking-wider uppercase px-2 py-0.5 rounded bg-white/10 text-white/80">
            {type}
          </span>
          {specialMeta ? (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-bold font-mono tracking-wider uppercase px-2 py-0.5 rounded border"
              style={{
                borderColor: `${specialMeta.primaryAccent}80`,
                color: specialMeta.primaryAccent,
                backgroundColor: `${specialMeta.primaryAccent}1A`,
              }}
            >
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                #{specialMeta.kastaRank} {specialMeta.shortLabel}
              </span>
            </span>
          ) : (
            <RarityMaterialTag tier={tierKey} size="sm" />
          )}
        </div>
        <StatusBadge status={verification} size="sm" />
      </div>

      {/* Member Profile (Uniform 4:5 Portrait Frame) */}
      <div className="flex items-center gap-4">
        <div className="relative w-20 h-24 rounded-lg overflow-hidden shrink-0 border border-white/15 bg-[#13151C] flex items-center justify-center">
          {data.photoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={data.photoUrl}
              alt={displayTitle}
              className={`w-full h-full object-cover ${
                isPortraitEntity ? "object-top" : "object-center"
              }`}
            />
          ) : (
            <span className="font-heading text-xl font-black uppercase text-white/75">
              {displayTitle.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-base font-extrabold text-white truncate">
            {data.ign || data.name}
          </span>
          <span className="text-xs text-white/60 truncate">{data.name}</span>
          <span className="text-[11px] font-mono text-[#FF1752] mt-0.5 font-bold">
            {data.esportId || "ID-PENDING"}
          </span>
          {specialMeta && (
            <span
              className="text-[10px] font-mono font-bold uppercase tracking-wider mt-1 truncate"
              style={{ color: specialMeta.primaryAccent }}
            >
              {data.specialCardLabel || specialMeta.defaultSubLabel}
            </span>
          )}
        </div>
      </div>

      {/* Metadata Details */}
      <div className="grid grid-cols-2 gap-2 text-xs bg-white/[0.02] p-2.5 rounded-lg border border-white/[0.06]">
        <div className="flex items-center gap-1.5 text-white/70">
          <Gamepad2 className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <span className="truncate">{data.game || "-"}</span>
        </div>
        <div className="flex items-center gap-1.5 text-white/70">
          <MapPin className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <span className="truncate">{data.region || "-"}</span>
        </div>
      </div>

      {/* Role & Division */}
      <div className="flex items-center justify-between text-[11px] text-white/50 pt-1">
        <span>
          Peran: <strong className="text-white/80 font-medium">{data.role || "-"}</strong>
        </span>
        {data.division && (
          <span>
            Divisi: <strong className="text-white/80 font-medium">{data.division}</strong>
          </span>
        )}
      </div>
    </Card>
  );
}
