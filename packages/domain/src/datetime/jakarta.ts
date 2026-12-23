const NAIVE_ISO_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Parses an HTML <input type="datetime-local"> value entered in Indonesia WIB (Asia/Jakarta, UTC+07:00)
 * into a canonical UTC ISO-8601 TIMESTAMPTZ string.
 * If the value already carries an explicit timezone offset (Z, +07:00, -05:00, etc.), preserves it.
 */
export function parseJakartaDateTimeToIso(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const normalized = NAIVE_ISO_LOCAL_RE.test(trimmed) ? `${trimmed}+07:00` : trimmed;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/**
 * Converts a UTC ISO-8601 TIMESTAMPTZ string back into a WIB (UTC+07:00) "YYYY-MM-DDTHH:mm"
 * string suitable for HTML <input type="datetime-local"> value binding.
 */
export function formatIsoToJakartaInput(iso?: string | null): string {
  if (!iso || typeof iso !== "string") return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  const shifted = new Date(parsed.getTime() + JAKARTA_OFFSET_MS);
  return shifted.toISOString().slice(0, 16);
}

/**
 * Formats an ISO string into concise Indonesian WIB display text (e.g., "23 Des 2026, 13:35 WIB").
 */
export function formatIsoToJakartaDisplay(iso?: string | null): string {
  if (!iso || typeof iso !== "string") return "-";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "-";
  return (
    parsed.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }) + " WIB"
  );
}
