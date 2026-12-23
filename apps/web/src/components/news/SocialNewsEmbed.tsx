"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Play, ExternalLink, X, ArrowRight, Loader2, Film, Camera } from "lucide-react";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import {
  buildYouTubeEmbedUrl,
  buildInstagramEmbedUrl,
  sanitizeNewsMediaUrl,
  type NewsEmbedMeta,
  type NewsMediaType,
} from "@esport-sumbar/domain";

export interface SocialNewsModalItem {
  title: string;
  slug: string;
  category: string;
  region: string;
  date: string;
  summary?: string | null;
  coverImage?: string | null;
  mediaType: NewsMediaType;
  embedId?: string | null;
  externalMediaUrl?: string | null;
  embedMeta?: NewsEmbedMeta | null;
}

export function getNewsMediaBadgeLabel(
  mediaType?: NewsMediaType,
  embedMeta?: NewsEmbedMeta | null
): string {
  if (mediaType === "youtube") {
    if (embedMeta?.kind === "shorts" || embedMeta?.aspectRatio === "9:16") {
      return "YOUTUBE SHORTS";
    }
    if (embedMeta?.kind === "live") {
      return "YOUTUBE LIVE";
    }
    return "VIDEO YOUTUBE";
  }
  if (mediaType === "instagram") {
    if (embedMeta?.kind === "reel") {
      return "INSTAGRAM REEL";
    }
    return "INSTAGRAM POST";
  }
  return "ARTIKEL";
}

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export interface YouTubeCinemaPlayerProps {
  embedId: string;
  title: string;
  coverImage?: string | null;
  externalUrl?: string | null;
  embedMeta?: NewsEmbedMeta | null;
  compact?: boolean;
  autoPlayOnMount?: boolean;
  className?: string;
}

export function YouTubeCinemaPlayer({
  embedId,
  title,
  coverImage,
  externalUrl,
  embedMeta,
  compact = false,
  autoPlayOnMount = false,
  className = "",
}: YouTubeCinemaPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(Boolean(autoPlayOnMount));
  const [imgError, setImgError] = useState(false);

  const isShorts =
    embedMeta?.kind === "shorts" || embedMeta?.aspectRatio === "9:16";
  const badgeLabel = getNewsMediaBadgeLabel("youtube", embedMeta);
  const channelName = embedMeta?.authorName || null;

  const fallbackThumb = `https://i.ytimg.com/vi/${embedId}/hqdefault.jpg`;
  const primaryThumb =
    sanitizeNewsMediaUrl(coverImage) ||
    sanitizeNewsMediaUrl(embedMeta?.thumbnailUrl) ||
    fallbackThumb;
  const activeThumb = imgError ? fallbackThumb : primaryThumb;

  const embedUrl = buildYouTubeEmbedUrl(embedId, { autoplay: true });
  const safeWatchUrl =
    externalUrl && /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(externalUrl)
      ? externalUrl
      : isShorts
      ? `https://www.youtube.com/shorts/${embedId}`
      : `https://www.youtube.com/watch?v=${embedId}`;

  if (!embedUrl) {
    return null;
  }

  return (
    <div
      className={`rounded-xl overflow-hidden bg-[#0E1016] border border-white/14 shadow-panel ${className}`}
    >
      <div className="h-[3px] w-full marawa-top-stripe" aria-hidden="true" />

      <div
        className={`relative w-full bg-[#07080B] ${
          isShorts && !compact
            ? "py-5 px-4 flex items-center justify-center"
            : ""
        }`}
      >
        <div
          className={`relative overflow-hidden bg-[#07080B] ${
            isShorts && !compact
              ? "w-full max-w-[360px] aspect-[9/16] rounded-lg border border-white/12 mx-auto"
              : "w-full aspect-video"
          }`}
        >
          {isPlaying ? (
            <iframe
              src={embedUrl}
              title={title}
              width={isShorts ? 360 : 1280}
              height={isShorts ? 640 : 720}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="w-full h-full border-0 block"
            />
          ) : (
            <div className="relative w-full h-full group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeThumb}
                alt={title}
                width={isShorts ? 360 : 1280}
                height={isShorts ? 640 : 720}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />

              {/* Multi-stop vignette ensuring WCAG AA contrast over bright video frames */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B0C10]/90 via-[#0B0C10]/35 to-[#0B0C10]/65"
              />

              {/* Top Left Media Badge + Channel Credit */}
              <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B0C10]/90 border border-[#D91147]/60 text-[11px] font-mono font-bold uppercase tracking-wider text-[#F7F6F2]">
                  <Film className="w-3.5 h-3.5 text-[#FF4D79]" aria-hidden="true" />
                  <span>{badgeLabel}</span>
                </span>

                {channelName && (
                  <span className="px-2.5 py-1 rounded-md bg-[#0B0C10]/85 border border-white/15 text-[11px] font-mono text-[#D8A93A] truncate max-w-[220px]">
                    {channelName}
                  </span>
                )}
              </div>

              {/* Center Architectural Minang Crimson Play Trigger */}
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  aria-label={`Putar video YouTube: ${title}`}
                  className="min-h-[56px] min-w-[56px] w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl bg-[#D91147] hover:bg-[#B80D3B] active:scale-95 text-white border border-white/25 shadow-card flex items-center justify-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F6F2]"
                >
                  <Play
                    className="w-7 h-7 sm:w-8 sm:h-8 fill-white translate-x-[1px]"
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Bottom Facade Prompt */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <span className="text-xs font-mono font-semibold text-[#F7F6F2] bg-[#0B0C10]/80 px-2.5 py-1 rounded-md">
                  Klik untuk memutar langsung di halaman ini
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Bottom Control Bar with Resilient Fallback Link */}
      <div className="px-4 py-2.5 bg-[#13151C] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[11px] text-[#A8ABB6] truncate">
          {channelName
            ? `Kanal: ${channelName}`
            : "Pemutar YouTube Mode Privasi (No-Cookie)"}
        </span>
        <a
          href={safeWatchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#F7F6F2] hover:text-[#D8A93A] transition-colors min-h-[36px] px-1"
        >
          <span>Tonton di YouTube</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export interface InstagramEditorialEmbedProps {
  embedId: string;
  title: string;
  externalUrl?: string | null;
  embedMeta?: NewsEmbedMeta | null;
  className?: string;
}

export function InstagramEditorialEmbed({
  embedId,
  title,
  externalUrl,
  embedMeta,
  className = "",
}: InstagramEditorialEmbedProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  const kind = embedMeta?.kind === "reel" ? "reel" : embedMeta?.kind === "tv" ? "tv" : "post";
  const isReel = kind === "reel";
  const embedUrl = buildInstagramEmbedUrl(embedId, kind);

  const safePostUrl =
    externalUrl && /^https:\/\/(www\.)?instagram\.com\//i.test(externalUrl)
      ? externalUrl
      : `https://www.instagram.com/${isReel ? "reel" : kind === "tv" ? "tv" : "p"}/${embedId}/`;

  const handleLabel = embedMeta?.authorHandle
    ? `@${embedMeta.authorHandle.replace(/^@/, "")}`
    : embedMeta?.authorName || null;

  if (!embedUrl) {
    return null;
  }

  return (
    <div
      className={`rounded-xl overflow-hidden bg-[#0E1016] border border-white/14 shadow-panel ${className}`}
    >
      <div className="h-[3px] w-full marawa-top-stripe" aria-hidden="true" />

      {/* Bespoke Dark Obsidian Header Bar */}
      <div className="px-4 py-3 bg-[#13151C] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#D91147]/15 border border-[#D91147]/40 text-[#FF4D79] flex items-center justify-center shrink-0">
            <InstagramGlyph className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#F7F6F2]">
              {isReel ? "INSTAGRAM REEL" : "INSTAGRAM OFFICIAL POST"}
            </span>
            {handleLabel && (
              <span className="block font-mono text-[11px] text-[#D8A93A] truncate">
                {handleLabel}
              </span>
            )}
          </div>
        </div>

        <a
          href={safePostUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-white/20 hover:border-[#D8A93A] text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] transition-colors shrink-0"
        >
          <span>Buka di Instagram</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Responsive Dark-Framed Instagram Iframe Container */}
      <div className="p-3 sm:p-5 bg-[#0B0C10]">
        <div
          className={`relative max-w-[540px] mx-auto w-full rounded-xl overflow-hidden border border-white/12 bg-[#14161D] ${
            isReel ? "min-h-[600px]" : "min-h-[520px]"
          }`}
        >
          {!isLoaded && (
            <div
              aria-live="polite"
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#14161D] text-[#A8ABB6] p-6 text-center"
            >
              <Loader2 className="w-6 h-6 text-[#D8A93A] animate-spin" aria-hidden="true" />
              <span className="font-mono text-xs uppercase tracking-wider text-[#F7F6F2]">
                Memuat postingan Instagram...
              </span>
              <span className="text-xs text-[#A8ABB6] max-w-xs">
                Konten resmi dimuat langsung dari Instagram tanpa membebani penyimpanan web.
              </span>
            </div>
          )}

          <iframe
            src={embedUrl}
            title={title}
            width={540}
            height={isReel ? 640 : 560}
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
            referrerPolicy="strict-origin-when-cross-origin"
            className={`w-full border-0 block transition-opacity duration-300 bg-white ${
              isReel ? "min-h-[600px]" : "min-h-[520px]"
            } ${isLoaded ? "opacity-100" : "opacity-0"}`}
          />
        </div>
      </div>

      {/* Resilient Fallback Note for Strict Tracker Blockers */}
      <div className="px-4 py-3 bg-[#13151C] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#A8ABB6]">
        <span>
          Jika postingan tidak tampil karena pemblokir pelacak browser, buka langsung di Instagram.
        </span>
        <a
          href={safePostUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#D8A93A] hover:text-[#F7F6F2] transition-colors shrink-0"
        >
          <span>Buka Postingan Asli</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export interface InstagramPreviewStageProps {
  title: string;
  slug: string;
  coverImage?: string | null;
  summary?: string | null;
  embedMeta?: NewsEmbedMeta | null;
  onOpenQuickView?: () => void;
  compact?: boolean;
}

export function InstagramEditorialPreviewCard({
  title,
  slug,
  coverImage,
  summary,
  embedMeta,
  onOpenQuickView,
  compact = false,
}: InstagramPreviewStageProps) {
  const safeCover = sanitizeNewsMediaUrl(coverImage);
  const badgeLabel = getNewsMediaBadgeLabel("instagram", embedMeta);
  const handleLabel = embedMeta?.authorHandle
    ? `@${embedMeta.authorHandle.replace(/^@/, "")}`
    : embedMeta?.authorName || BRAND_CONTACT.instagramHandle;

  return (
    <div className="rounded-xl overflow-hidden bg-[#0E1016] border border-[#D8A93A]/25 shadow-panel flex flex-col justify-between">
      <div className="h-[3px] w-full marawa-top-stripe" aria-hidden="true" />

      <div className="relative flex-1 flex flex-col justify-between p-5 sm:p-6 gap-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D91147]/15 border border-[#D91147]/40 text-[11px] font-mono font-bold uppercase tracking-wider text-[#FF4D79]">
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{badgeLabel}</span>
          </span>
          <span className="font-mono text-xs font-bold text-[#D8A93A] truncate">
            {handleLabel}
          </span>
        </div>

        {safeCover ? (
          <div
            className={`w-full overflow-hidden rounded-lg border border-white/12 bg-[#14161D] ${
              compact ? "aspect-[16/9]" : "aspect-[16/10]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeCover}
              alt={title}
              width={640}
              height={400}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="py-5 px-5 rounded-lg bg-[#14161D] border border-white/10 flex flex-col gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#A8ABB6]">
              Sorotan Resmi Instagram
            </span>
            <p className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] leading-tight line-clamp-3">
              {title}
            </p>
            {summary && (
              <p className="text-xs sm:text-sm text-[#A8ABB6] line-clamp-2 leading-relaxed mt-1">
                {summary}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          {onOpenQuickView ? (
            <button
              type="button"
              onClick={onOpenQuickView}
              className="btn-v5-primary text-xs uppercase tracking-wider"
            >
              <span>Lihat Postingan IG</span>
            </button>
          ) : (
            <Link
              href={`/news/${slug}`}
              className="btn-v5-primary text-xs uppercase tracking-wider"
            >
              <span>Lihat Postingan</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          )}

          {onOpenQuickView && (
            <Link
              href={`/news/${slug}`}
              className="link-editorial text-xs uppercase tracking-wider text-[#F7F6F2] hover:text-[#D8A93A]"
            >
              <span>Buka Halaman Warta</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export interface SocialNewsQuickModalProps {
  item: SocialNewsModalItem | null;
  onClose: () => void;
}

export function SocialNewsQuickModal({ item, onClose }: SocialNewsQuickModalProps) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!item) return;
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [item, handleKeyDown]);

  if (!item) return null;

  const badgeLabel = getNewsMediaBadgeLabel(item.mediaType, item.embedMeta);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="social-news-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#0B0C10] border border-white/15 rounded-2xl overflow-hidden shadow-panel my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[3px] w-full marawa-top-stripe shrink-0" aria-hidden="true" />

        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/12 flex items-start justify-between gap-4 shrink-0 bg-[#13151C]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider mb-1">
              <span className="font-bold text-[#FF4D79]">{badgeLabel}</span>
              <span className="text-white/30">/</span>
              <span className="text-[#D8A93A]">{item.category}</span>
              <span className="text-white/30">/</span>
              <span className="text-[#A8ABB6]">{item.region}</span>
            </div>
            <h2
              id="social-news-modal-title"
              className="font-heading text-xl sm:text-2xl font-black uppercase text-[#F7F6F2] leading-tight line-clamp-2"
            >
              {item.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau media"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-white/[0.06] hover:bg-white/15 text-[#F7F6F2] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4">
          {item.mediaType === "youtube" && item.embedId && (
            <YouTubeCinemaPlayer
              embedId={item.embedId}
              title={item.title}
              coverImage={item.coverImage}
              externalUrl={item.externalMediaUrl}
              embedMeta={item.embedMeta}
              autoPlayOnMount={true}
            />
          )}

          {item.mediaType === "instagram" && item.embedId && (
            <InstagramEditorialEmbed
              embedId={item.embedId}
              title={item.title}
              externalUrl={item.externalMediaUrl}
              embedMeta={item.embedMeta}
            />
          )}

          {item.summary && (
            <p className="text-sm text-[#A8ABB6] leading-relaxed">{item.summary}</p>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/12 bg-[#13151C] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="font-mono text-xs text-[#8B8F9C]">{item.date}</span>
          <div className="flex items-center gap-3">
            <Link
              href={`/news/${item.slug}`}
              onClick={onClose}
              className="btn-v5-primary text-xs uppercase tracking-wider"
            >
              <span>Buka Detail Berita</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="btn-v5-outline-dark text-xs uppercase tracking-wider"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
