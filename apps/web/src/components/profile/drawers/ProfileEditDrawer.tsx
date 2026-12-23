"use client";

import React, { useState } from "react";
import { X, Save, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button, Input, Textarea, Select } from "@esport-sumbar/ui";
import { REGIONS } from "@esport-sumbar/contracts";
import { useActiveGames } from "@/hooks/useActiveGames";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { updateProfileAction } from "@/app/actions/profile";

export interface ProfileEditDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UnifiedProfileDetail;
  onSuccess?: () => void;
}

export function ProfileEditDrawer({
  isOpen,
  onClose,
  profile,
  onSuccess,
}: ProfileEditDrawerProps) {
  const { games: activeGames } = useActiveGames();
  const isPersonal = profile.entityType === "player" || profile.entityType === "coach";
  const isVenue = profile.entityType === "venue";

  const [displayName, setDisplayName] = useState(profile.displayName || "");
  const [ign, setIgn] = useState(profile.ign || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [roleName, setRoleName] = useState(profile.roleName || "");
  const [game, setGame] = useState(
    profile.mainGameName ||
      profile.attributes?.game_division ||
      profile.attributes?.primary_game ||
      "Mobile Legends: Bang Bang"
  );
  const [regionCode, setRegionCode] = useState(profile.regionCode || "PDG");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || "");
  const [isLookingForTeam, setIsLookingForTeam] = useState(
    profile.attributes?.is_looking_for_team ?? false
  );

  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    try {
      const nextMetadata: Record<string, unknown> = {
        ...profile.attributes,
        region_code: regionCode,
      };

      if (!isVenue) {
        const needle = String(game || "").trim().toLowerCase();
        const matchedGame = activeGames.find(
          (g) =>
            g.name.toLowerCase() === needle ||
            g.id.toLowerCase() === needle ||
            g.slug.toLowerCase() === needle ||
            g.shortName.toLowerCase() === needle
        );
        nextMetadata.primary_game = matchedGame ? matchedGame.name : game;
        if (matchedGame) {
          nextMetadata.game_id = matchedGame.id;
        }
        if (profile.entityType === "team") {
          nextMetadata.game_division = matchedGame ? matchedGame.name : game;
        }
      }
      if (isPersonal) {
        nextMetadata.is_looking_for_team = isLookingForTeam;
      }

      const result = await updateProfileAction(profile.id, {
        displayName,
        ign: isPersonal ? ign : profile.ign || undefined,
        bio,
        roleName: isPersonal ? roleName : profile.roleName || undefined,
        avatarUrl: avatarUrl || undefined,
        metadata: nextMetadata,
      });

      if (result.success) {
        setMessage({
          type: "success",
          text: result.message || "Profil berhasil diperbarui!",
        });
        if (onSuccess) onSuccess();
        setTimeout(() => {
          onClose();
        }, 900);
      } else {
        setMessage({
          type: "error",
          text: result.error || "Gagal memperbarui data profil.",
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan sistem.";
      setMessage({ type: "error", text: msg });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-[#05051A]/80" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-[#0C0C26] border-l border-[#242456] h-full overflow-y-auto flex flex-col z-10 shadow-2xl p-6 sm:p-7">
        <div className="flex items-center justify-between border-b border-[#242456] pb-4 mb-5">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-mono text-[#FF4D79] font-semibold uppercase tracking-wider">
              Panel Pengelolaan
            </span>
            <h2 className="font-heading text-2xl font-bold uppercase text-white">Edit Profil</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel edit"
            className="w-10 h-10 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-[#C8CEEA] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {message && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 mb-5 ${
              message.type === "success"
                ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                : "bg-[#F04438]/10 border-[#F04438]/30 text-[#F87171]"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-1">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#C8CEEA]">
              {isPersonal ? "Nama Lengkap / Identitas" : "Nama Resmi Organisasi / Entitas"}
            </label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nama resmi..."
              required
            />
          </div>

          {isPersonal && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#C8CEEA]">
                In-Game Name (IGN) / Alias
              </label>
              <Input
                value={ign}
                onChange={(e) => setIgn(e.target.value)}
                placeholder="Nickname resmi di game..."
              />
            </div>
          )}

          {!isVenue && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#C8CEEA]">
                {profile.entityType === "team" ? "Divisi Game Utama" : "Cabang Game Utama"}
              </label>
              <Select value={game} onChange={(e) => setGame(e.target.value)}>
                {activeGames.map((g) => (
                  <option key={g.id} value={g.name} className="bg-[#0C0C26] text-white">
                    {g.name} ({g.shortName})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#C8CEEA]">
              Kota / Kabupaten Domisili (Sumatera Barat)
            </label>
            <Select value={regionCode} onChange={(e) => setRegionCode(e.target.value)}>
              {REGIONS.map((r) => (
                <option key={r.code} value={r.code} className="bg-[#0C0C26] text-white">
                  {r.name} ({r.code})
                </option>
              ))}
            </Select>
          </div>

          {isPersonal && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#C8CEEA]">
                Peran / Posisi Spesialis
              </label>
              <Input
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="Contoh: Midlaner, Rusher, IGL, Pelatih Strategi..."
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#C8CEEA]">URL Foto Profil / Logo</label>
            <Input
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#C8CEEA]">Bio Singkat</label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Ceritakan pengalaman, prestasi, atau profil singkat..."
            />
          </div>

          {isPersonal && (
            <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">Status Terbuka untuk Tim</span>
                <span className="text-xs text-[#8E97B4]">
                  Tampilkan tanda Looking for Team di halaman profil publik.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isLookingForTeam}
                onClick={() => setIsLookingForTeam(!isLookingForTeam)}
                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                  isLookingForTeam ? "bg-[#D91147]" : "bg-white/20"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${
                    isLookingForTeam ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          )}

          <div className="pt-5 border-t border-[#242456] mt-auto flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1"
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving} className="flex-1">
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-1.5" />
                  <span>Simpan Perubahan</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
