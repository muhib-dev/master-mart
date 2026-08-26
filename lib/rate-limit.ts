import "server-only";
import { headers } from "next/headers";
import { AppError } from "@/core/errors";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * In-memory IP limiter. Honest on a single replica (the Coolify deployment
 * contract). Does not share state across instances.
 */
export async function assertRateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number }
): Promise<void> {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (bucket.count >= limit) {
    throw new AppError(429, "Too many requests. Please try again shortly.");
  }
  bucket.count += 1;
}

/** Prefer the proxy-set client IP; never the first X-Forwarded-For hop (spoofable). */
export function resolveClientIp(h: { get(name: string): string | null }): string {
  const realIp = h.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const last = hops.at(-1);
    if (last) return last;
  }

  return "unknown";
}

export async function clientIp(): Promise<string> {
  return resolveClientIp(await headers());
}
