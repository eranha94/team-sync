import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "nc_session";

export type Session = {
  phone: string;
  role: "admin" | "player";
  // Raised when a player is removed, which ends their sessions
  version: number;
  expires: number;
};

export function hmac(purpose: string, value: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Missing Supabase server configuration");

  return createHmac("sha256", secret)
    .update(`${purpose}:${value}`)
    .digest("base64url");
}

export function sameText(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function signSession(session: Session) {
  const body = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${body}.${hmac("session", body)}`;
}

export function readSession(token?: string): Session | null {
  const [body, signature] = (token ?? "").split(".");
  if (!body || !signature) return null;
  if (!sameText(signature, hmac("session", body))) return null;

  const session = JSON.parse(
    Buffer.from(body, "base64url").toString()
  ) as Session;
  return session.expires > Date.now() ? session : null;
}
