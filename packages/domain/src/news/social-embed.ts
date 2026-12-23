export type NewsMediaType = "article" | "instagram" | "youtube";

export interface NewsEmbedMeta {
  kind?: "post" | "reel" | "tv" | "video" | "shorts" | "live";
  authorName?: string | null;
  authorHandle?: string | null;
  aspectRatio?: "16:9" | "9:16" | "4:5";
  thumbnailUrl?: string | null;
  captionPreview?: string | null;
}

export interface ParsedSocialNewsEmbed {
  mediaType: "instagram" | "youtube";
  kind: "post" | "reel" | "tv" | "video" | "shorts" | "live";
  embedId: string;
  canonicalUrl: string;
  embedUrl: string;
  defaultThumbnailUrl: string | null;
  aspectRatio: "16:9" | "9:16" | "4:5";
  authorHandle: string | null;
}

const INSTAGRAM_SHORTCODE_RE = /^[A-Za-z0-9_-]{5,40}$/;
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const SAFE_HANDLE_RE = /^[A-Za-z0-9._]{1,40}$/;

function parseHttpsUrl(raw: string): URL | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url;
  } catch {
    return null;
  }
}

export function parseInstagramPostUrl(raw: string): ParsedSocialNewsEmbed | null {
  const url = parseHttpsUrl(raw);
  if (!url) return null;

  const host = url.hostname.toLowerCase();
  if (host !== "instagram.com" && host !== "www.instagram.com" && host !== "m.instagram.com") {
    return null;
  }

  const segments = url.pathname
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);

  let kindSegment: string | null = null;
  let shortcode: string | null = null;
  let authorHandle: string | null = null;

  // Formats: /p/{code}, /reel/{code}, /reels/{code}, /tv/{code}, /{user}/p/{code}, /{user}/reel/{code}
  if (segments.length >= 2 && ["p", "reel", "reels", "tv"].includes(segments[0].toLowerCase())) {
    kindSegment = segments[0].toLowerCase();
    shortcode = segments[1];
  } else if (
    segments.length >= 3 &&
    ["p", "reel", "reels", "tv"].includes(segments[1].toLowerCase())
  ) {
    if (SAFE_HANDLE_RE.test(segments[0])) {
      authorHandle = segments[0];
    }
    kindSegment = segments[1].toLowerCase();
    shortcode = segments[2];
  }

  if (!kindSegment || !shortcode || !INSTAGRAM_SHORTCODE_RE.test(shortcode)) {
    return null;
  }

  const normalizedPathKind = kindSegment === "reels" ? "reel" : kindSegment;
  const kind: "post" | "reel" | "tv" =
    normalizedPathKind === "reel" ? "reel" : normalizedPathKind === "tv" ? "tv" : "post";

  const canonicalUrl = `https://www.instagram.com/${normalizedPathKind}/${shortcode}/`;
  const embedUrl = `https://www.instagram.com/${normalizedPathKind}/${shortcode}/embed/captioned/`;

  return {
    mediaType: "instagram",
    kind,
    embedId: shortcode,
    canonicalUrl,
    embedUrl,
    defaultThumbnailUrl: null,
    aspectRatio: kind === "reel" ? "9:16" : "4:5",
    authorHandle,
  };
}

export function parseYouTubeVideoUrl(raw: string): ParsedSocialNewsEmbed | null {
  const url = parseHttpsUrl(raw);
  if (!url) return null;

  const host = url.hostname.toLowerCase();
  const isYouTubeHost =
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com" ||
    host === "www.youtube-nocookie.com";
  const isShortHost = host === "youtu.be" || host === "www.youtu.be";

  if (!isYouTubeHost && !isShortHost) return null;

  const segments = url.pathname
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);

  let videoId: string | null = null;
  let kind: "video" | "shorts" | "live" = "video";

  if (isShortHost) {
    videoId = segments[0] || null;
  } else if (segments[0]?.toLowerCase() === "watch") {
    videoId = url.searchParams.get("v");
  } else if (segments[0]?.toLowerCase() === "shorts" && segments[1]) {
    videoId = segments[1];
    kind = "shorts";
  } else if (segments[0]?.toLowerCase() === "live" && segments[1]) {
    videoId = segments[1];
    kind = "live";
  } else if (segments[0]?.toLowerCase() === "embed" && segments[1]) {
    videoId = segments[1];
  } else if (url.searchParams.get("v")) {
    videoId = url.searchParams.get("v");
  }

  if (!videoId || !YOUTUBE_ID_RE.test(videoId)) {
    return null;
  }

  const canonicalUrl =
    kind === "shorts"
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`;

  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
  const defaultThumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return {
    mediaType: "youtube",
    kind,
    embedId: videoId,
    canonicalUrl,
    embedUrl,
    defaultThumbnailUrl,
    aspectRatio: kind === "shorts" ? "9:16" : "16:9",
    authorHandle: null,
  };
}

export function parseSocialNewsUrl(raw: string): ParsedSocialNewsEmbed | null {
  return parseInstagramPostUrl(raw) || parseYouTubeVideoUrl(raw);
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: { autoplay?: boolean }
): string | null {
  if (!videoId || !YOUTUBE_ID_RE.test(videoId.trim())) return null;
  const autoplay = options?.autoplay ? "1" : "0";
  return `https://www.youtube-nocookie.com/embed/${videoId.trim()}?autoplay=${autoplay}&rel=0&modestbranding=1`;
}

export function buildInstagramEmbedUrl(
  shortcode: string,
  kind?: string | null
): string | null {
  if (!shortcode || !INSTAGRAM_SHORTCODE_RE.test(shortcode.trim())) return null;
  const seg = kind === "reel" ? "reel" : kind === "tv" ? "tv" : "p";
  return `https://www.instagram.com/${seg}/${shortcode.trim()}/embed/captioned/`;
}

export function sanitizeNewsMediaUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return undefined;
  }
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) {
      return undefined;
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return undefined;
    const host = parsed.hostname.toLowerCase();
    const isAllowed =
      host.endsWith(".supabase.co") ||
      host.endsWith(".supabase.in") ||
      host === "i.ytimg.com" ||
      host === "img.youtube.com" ||
      host.endsWith(".cdninstagram.com") ||
      host.endsWith(".fbcdn.net");
    return isAllowed ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function isValidNewsMediaType(raw: unknown): raw is NewsMediaType {
  return raw === "article" || raw === "instagram" || raw === "youtube";
}
