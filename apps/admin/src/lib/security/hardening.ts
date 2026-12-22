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
