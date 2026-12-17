import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "nm_admin";
const SESSION_MS = 1000 * 60 * 60 * 12;

function adminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

export function adminPasswordConfigured() {
  return adminPassword().length >= 8;
}

export function verifyPassword(input: string) {
  const expected = adminPassword();
  if (!adminPasswordConfigured()) return false;
  const actual = createHmac("sha256", "nm-admin-login").update(input).digest();
  const valid = createHmac("sha256", "nm-admin-login").update(expected).digest();
  return timingSafeEqual(actual, valid);
}

export function createSessionToken(now = Date.now()) {
  const exp = now + SESSION_MS;
  const payload = `v1.${exp}`;
  const mac = createHmac("sha256", adminPassword()).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()) {
  if (!token || !adminPasswordConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [version, expRaw, mac] = parts;
  if (version !== "v1" || !expRaw || !mac) return false;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < now) return false;

  const payload = `${version}.${expRaw}`;
  const expected = createHmac("sha256", adminPassword()).update(payload).digest("base64url");
  const actual = Buffer.from(mac);
  const valid = Buffer.from(expected);
  if (actual.length !== valid.length) return false;
  return timingSafeEqual(actual, valid);
}

export function requestIsSecure(request: Request) {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0]?.trim() === "https";
  return new URL(request.url).protocol === "https:";
}

export function adminCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: SESSION_MS / 1000,
  };
}

export async function isAdmin() {
  if (!adminPasswordConfigured()) return false;
  const jar = await cookies();
  return verifySessionToken(jar.get(ADMIN_COOKIE)?.value);
}
