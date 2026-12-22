export const ADMIN_VERIFY_COOKIE = "esb_adm_v";
export const ADMIN_VERIFY_TTL_SECONDS = 60;

async function computeHmacHex(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const sigBytes = new Uint8Array(sigBuf);
  let hex = "";
  for (let i = 0; i < sigBytes.length; i++) {
    hex += sigBytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

/**
 * Signs a short-lived (60s) admin verification token (`userId|email|exp.hmac`)
 * using Web Crypto HMAC-SHA256 (compatible with both Edge middleware & Node Server Actions).
 */
export async function signAdminCookieToken(
  userId: string,
  email: string,
  secret: string,
  ttlSeconds = ADMIN_VERIFY_TTL_SECONDS
): Promise<string> {
  const safeEmail = (email || "").replace(/[|.]/g, (ch) => (ch === "|" ? "" : ch));
  const exp = Date.now() + ttlSeconds * 1000;
  const payload = `${userId}|${safeEmail}|${exp}`;
  const hex = await computeHmacHex(payload, secret);
  return `${payload}.${hex}`;
}

/**
 * Verifies the short-lived HMAC-SHA256 admin cookie locally in < 0.2ms with zero network hops.
 */
export async function verifyAdminCookieToken(
  cookieVal: string | undefined,
  secret: string
): Promise<{ valid: boolean; userId?: string; email?: string }> {
  if (!cookieVal || !secret) return { valid: false };
  const lastDot = cookieVal.lastIndexOf(".");
  if (lastDot <= 0) return { valid: false };

  const payload = cookieVal.slice(0, lastDot);
  const sig = cookieVal.slice(lastDot + 1);
  if (!/^[0-9a-f]{64}$/i.test(sig)) return { valid: false };

  const expectedSig = await computeHmacHex(payload, secret);
  if (sig.length !== expectedSig.length) return { valid: false };

  // Constant-time string comparison
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  if (diff !== 0) return { valid: false };

  const parts = payload.split("|");
  // Backward compatible with older 2-part (userId|exp) and newer 3-part (userId|email|exp) tokens
  const userId = parts[0];
  const email = parts.length >= 3 ? parts[1] : "";
  const expStr = parts.length >= 3 ? parts[2] : parts[1];
  const exp = Number(expStr);

  if (!userId || !Number.isFinite(exp) || Date.now() > exp) {
    return { valid: false };
  }

  return { valid: true, userId, email };
}
