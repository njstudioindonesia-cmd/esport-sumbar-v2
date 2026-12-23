/**
 * Fault-isolation utility for Server Components and API handlers.
 * Ensures an isolated query failure or slow timeout in one feature band
 * (e.g., Ads, Tournaments, Social, News) NEVER cascades into a full-page crash.
 */
export async function safeAsync<T>(
  fn: () => Promise<T>,
  fallback: T,
  contextLabel?: string,
  timeoutMs?: number
): Promise<T> {
  try {
    if (timeoutMs && timeoutMs > 0) {
      let timer: ReturnType<typeof setTimeout> | null = null;
      const timeoutPromise = new Promise<T>((resolve) => {
        timer = setTimeout(() => {
          if (contextLabel) {
            console.warn(`[FaultIsolation] Timeout (${timeoutMs}ms) on ${contextLabel}, using fallback.`);
          }
          resolve(fallback);
        }, timeoutMs);
      });

      try {
        const result = await Promise.race([fn(), timeoutPromise]);
        return result;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    return await fn();
  } catch (err) {
    if (contextLabel) {
      console.warn(
        `[FaultIsolation] Isolated failure in ${contextLabel}:`,
        err instanceof Error ? err.message : err
      );
    }
    return fallback;
  }
}
