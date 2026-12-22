import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "rn_admin";

type SessionPayload = {
  role: "admin";
  demo: boolean;
  exp: number;
  nonce: string;
};

function sessionSecret(): string {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (password) return `rose-networks:${password}`;
  const store = globalThis as typeof globalThis & { roseDemoSecret?: string };
  store.roseDemoSecret ??= randomBytes(32).toString("hex");
  return store.roseDemoSecret;
}

export function isDemoAdminMode(): boolean {
  return !process.env.ADMIN_PASSWORD?.trim();
}

export function adminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

function encodeSession(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (payload.role !== "admin" || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    if (payload.demo && !isDemoAdminMode()) return null;
    if (!payload.demo && isDemoAdminMode()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function passwordsMatch(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(Buffer.from(expected), Buffer.from(expected));
    return false;
  }
  return timingSafeEqual(a, b);
}

export function createSessionToken(demo: boolean): string {
  return encodeSession({
    role: "admin",
    demo,
    exp: Date.now() + 1000 * 60 * 60 * 12,
    nonce: randomBytes(8).toString("hex"),
  });
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  return decodeSession(jar.get(ADMIN_COOKIE)?.value);
}

export function readSessionFromCookieHeader(header: string | null): SessionPayload | null {
  if (!header) return null;
  const parts = header.split(";").map((part) => part.trim());
  const match = parts.find((part) => part.startsWith(`${ADMIN_COOKIE}=`));
  if (!match) return null;
  return decodeSession(decodeURIComponent(match.slice(ADMIN_COOKIE.length + 1)));
}

export function sessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`;
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function requireAdmin(request: Request): SessionPayload | Response {
  const session = readSessionFromCookieHeader(request.headers.get("cookie"));
  if (!session) {
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  }
  return session;
}
