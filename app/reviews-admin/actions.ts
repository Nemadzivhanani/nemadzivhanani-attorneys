"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp, isLimited, record } from "@/lib/ratelimit";

const COOKIE = "nra_reviews";
const LOCK_MS = 15 * 60 * 1000; // lock after 5 wrong tries per IP for 15 min

function token() {
  return createHash("sha256").update(`reviews-admin:${process.env.REVIEWS_ADMIN_PASSWORD ?? ""}`).digest("hex");
}

export async function isSignedIn() {
  if (!process.env.REVIEWS_ADMIN_PASSWORD) return false;
  const v = (await cookies()).get(COOKIE)?.value ?? "";
  const t = token();
  return v.length === t.length && timingSafeEqual(Buffer.from(v), Buffer.from(t));
}

export async function signIn(form: FormData) {
  const key = `admin-login:${await clientIp()}`;
  if (isLimited(key, 5, LOCK_MS)) redirect("/reviews-admin?locked=1");
  const given = createHash("sha256").update(String(form.get("password") ?? "")).digest();
  const real = createHash("sha256").update(process.env.REVIEWS_ADMIN_PASSWORD ?? "\0none").digest();
  if (process.env.REVIEWS_ADMIN_PASSWORD && timingSafeEqual(given, real)) {
    (await cookies()).set(COOKIE, token(), { httpOnly: true, secure: true, sameSite: "strict", path: "/reviews-admin", maxAge: 60 * 60 * 12 });
    redirect("/reviews-admin");
  }
  record(key, LOCK_MS);
  redirect("/reviews-admin?wrong=1");
}

export async function signOut() {
  (await cookies()).delete({ name: COOKIE, path: "/reviews-admin" });
  redirect("/reviews-admin");
}
