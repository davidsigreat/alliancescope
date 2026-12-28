/**
 * Limits how much one caller can ask of the public API. Each server instance counts on its own, and
 * answers the CDN already has aren't counted, so this is a backstop for the firewall's own rate limit.
 */
export const LIMIT = 120;
export const WINDOW_MS = 60_000;
/** Callers remembered at once, so that a flood from many addresses can't fill the memory. */
const MAX_CALLERS = 10_000;

export class RateLimit {
  private counts = new Map<string, number>();
  private endsAt = 0;
  private limit: number;
  private windowMs: number;

  constructor(limit = LIMIT, windowMs = WINDOW_MS) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  /** Counts a request. Returns 0 if it's allowed, else how many seconds to wait. */
  take(caller: string, now = Date.now()): number {
    if (now >= this.endsAt) {
      this.counts.clear();
      this.endsAt = now + this.windowMs;
    }
    const count = (this.counts.get(caller) ?? 0) + 1;
    if (count > this.limit) return Math.ceil((this.endsAt - now) / 1000);
    if (count > 1 || this.counts.size < MAX_CALLERS) this.counts.set(caller, count);
    return 0;
  }
}

/** Who's asking, from the address Vercel puts in the headers (callers can't change it). Null if unknown. */
export function callerOf(headers: Headers): string | null {
  const ip = (headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0] ?? "").trim().toLowerCase();
  if (!ip) return null;
  if (!ip.includes(":") || ip.includes(".")) return ip;
  // One IPv6 connection has a whole /64 of addresses to pick from, so they count as one caller.
  const [head, tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - start.length - end.length);
  const groups = [...start, ...Array<string>(zeros).fill("0"), ...end];
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}
