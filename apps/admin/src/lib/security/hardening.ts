/**
 * ESPORT SUMBAR V6: ADMIN PORTAL SECURITY HARDENING UTILITIES
 * Magic-byte binary image validation, strict URL validation, open-redirect guard, and rate limiting.
 */

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function detectSafeImageMime(
  bytes: Uint8Array
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (!bytes || bytes.length < 12) return null;

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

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

export function escapePostgrestLike(input: string): string {
  if (!input || typeof input !== "string") return "";
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function sanitizeSafeUrl(
  raw: string | null | undefined,
  options: { allowRelative?: boolean; requireHttps?: boolean } = {}
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  if (options.allowRelative && trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) {
      return null;
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const allowed = options.requireHttps ? ["https:"] : ["https:", "http:"];
    if (!allowed.includes(parsed.protocol)) return null;
    if (isBlockedSsrfHost(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeInternalPath(raw: string | null | undefined, fallback = "/"): string {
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
  return trimmed;
}

const adminRateBuckets = new Map<string, number[]>();

export function checkAdminRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const stamps = (adminRateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (stamps.length >= maxRequests) {
    adminRateBuckets.set(key, stamps);
    return false;
  }
  stamps.push(now);
  adminRateBuckets.set(key, stamps);
  return true;
}
