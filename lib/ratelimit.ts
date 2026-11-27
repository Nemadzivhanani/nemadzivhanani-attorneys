import { headers } from "next/headers";

// Simple in-memory limiter. LIMITATION: on serverless each instance has its own
// memory, so counts reset on cold starts and are not shared between instances.
// It still stops casual guessing and spam; no paid service needed.
const hits = new Map<string, number[]>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function recent(key: string, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length) hits.set(key, list);
  else hits.delete(key);
  return list;
}

export function isLimited(key: string, max: number, windowMs: number) {
  return recent(key, windowMs).length >= max;
}

export function record(key: string, windowMs: number) {
  const list = recent(key, windowMs);
  list.push(Date.now());
  hits.set(key, list);
}
