import crypto from "crypto";

/**
 * ESPORT SUMBAR V6: SUPER SECURITY HARDENING LAYER (Web)
 * Defense-in-depth primitives for URL validation, open-redirect prevention,
 * binary magic-byte file inspection, HTML escaping, PostgREST filter sanitization,
 * and sliding-window rate limiting.
 */

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

/**
 * Check if a hostname or IP literal targets loopback, RFC-1918, link-local,
 * CGNAT (100.64.0.0/10), IPv6 loopback/ULA/link-local, or IPv4-mapped IPv6 addresses.
 */
export function isBlockedSsrfHost(rawHostname: string): boolean {
  const host = rawHostname.replace(/^\[|\]$/g, "").trim().toLowerCase();
  if (!host) return true;

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "127.0.0.1" ||
    host === "169.254.169.254" ||
    host.startsWith("127.") ||
    host.startsWith("0.") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)
  ) {
    return true;
  }

  // IPv6 loopback (::1), unspecified (::), link-local (fe80::/10), ULA (fc00::/7), IPv4-mapped (::ffff:...)
  if (host.includes(":")) {
    const normalized = host.replace(/^0+:0+:0+:0+:0+:/, "::");
    if (
      host === "::1" ||
      host === "::" ||
      normalized === "::1" ||
      normalized === "::" ||
      /^0*:0*:0*:0*:0*:0*:0*:[01]$/.test(host) ||
      /^fe[89ab][0-9a-f]:/i.test(host) ||
      /^f[cd][0-9a-f]{2}:/i.test(host) ||
      host.includes("::ffff:") ||
      /^0*:0*:0*:0*:0*:ffff:/i.test(host)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Strict URL sanitizer rejecting javascript:, data:, vbscript:, protocol-relative //, and /\\ tricks.
 */
export function sanitizeSafeUrl(
  raw: string | null | undefined,
  options: { allowRelative?: boolean; requireHttps?: boolean } = {}
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  // Reject control chars or backslashes anywhere in scheme/prefix
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;

  if (options.allowRelative && trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) {
      return null;
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const allowedProtocols = options.requireHttps ? ["https:"] : ["https:", "http:"];
    if (!allowedProtocols.includes(parsed.protocol)) {
      return null;
    }
    // Block RFC-1918 / localhost / CGNAT / IPv6 private / metadata SSRF hosts on external links
    if (isBlockedSsrfHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Strict internal redirect path validator preventing open redirects (/\\evil.com, //evil.com).
 */
export function sanitizeInternalPath(raw: string | null | undefined, fallback = "/me"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    /[\r\n\u0000-\u001F]/.test(trimmed)
  ) {
    return fallback;
  }
  try {
    const origin = "https://esportsumbar.internal";
    const resolved = new URL(trimmed, origin);
    if (resolved.origin !== origin) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Validate uploaded image binary magic bytes (JPEG, PNG, WebP ONLY; strictly rejects SVG/HTML/JS spoofing).
 */
export function detectSafeImageMime(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (!bytes || bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Validate evidence binary magic bytes (JPEG, PNG, WebP, or PDF %PDF-).
 */
export function detectSafeEvidenceMime(
  bytes: Uint8Array
): "image/jpeg" | "image/png" | "image/webp" | "application/pdf" | null {
  const img = detectSafeImageMime(bytes);
  if (img) return img;

  // PDF: %PDF- (25 50 44 46 2D)
  if (
    bytes &&
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return "application/pdf";
  }

  return null;
}

/**
 * Escape HTML special characters for transactional emails and plain-text sinks.
 */
export function escapeHtml(input: string | null | undefined): string {
  if (!input) return "";
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escape LIKE/ILIKE wildcard characters (%, _, \) for PostgREST / PostgreSQL queries.
 */
export function escapePostgrestLike(input: string): string {
  if (!input || typeof input !== "string") return "";
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Strip PostgREST filter syntax delimiters (commas, parens, wildcards, backslashes) from .or() search terms.
 */
export function sanitizePostgrestSearch(raw: string | null | undefined, maxLen = 80): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/[,()\\*%;]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

/**
 * Constant-time secret token comparison safe against length mismatch RangeError.
 */
export function safeTimingCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Clean sliding-window rate limiter (per-instance memory guard with bounded map size).
 */
const rateBuckets = new Map<string, number[]>();
const MAX_BUCKETS = 4000;

export function checkSlidingRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, stamps] of rateBuckets.entries()) {
      if (stamps.length === 0 || stamps[stamps.length - 1] < cutoff) {
        rateBuckets.delete(k);
      }
    }
  }

  const timestamps = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - timestamps.length),
    retryAfterSec: 0,
  };
}

/**
 * Extract trusted client IP (prefers Vercel trusted header over spoofable x-forwarded-for).
 */
export function extractClientIp(headersObj: Headers): string {
  const vercelIp = headersObj.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = headersObj.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const xff = headersObj.get("x-forwarded-for")?.split(",").pop()?.trim();
  return xff || "unknown";
}

/**
 * Check if an entity type requires explicit Admin ESPORT SUMBAR approval + S&K consent.
 */
export const APPROVAL_REQUIRED_ENTITIES = new Set([
  "organizer",
  "community",
  "school",
  "campus",
  "venue",
]);

export function requiresAdminApproval(entityType: string): boolean {
  return APPROVAL_REQUIRED_ENTITIES.has(entityType);
}
