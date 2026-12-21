import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import {
  hmac,
  sameText,
  SESSION_COOKIE,
  type Session,
  signSession,
} from "@/lib/tactics/session";
import {
  claim,
  claimAttempt,
  ensureBucket,
  fail,
  findAdmin,
  getAdminClient,
  isPhone,
  normalizePhone,
  readAccess,
  writeAccess,
} from "@/lib/tactics/store";

export const runtime = "nodejs";

const DAY = 24 * 60 * 60 * 1000;
const WRONG = "הטלפון או הקוד שגויים";

function enter(session: Omit<Session, "expires">, days: number) {
  const response = NextResponse.json({ success: true });
  response.cookies.set(
    SESSION_COOKIE,
    signSession({ ...session, expires: Date.now() + days * DAY }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: (days * DAY) / 1000,
    }
  );
  return response;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { phone?: string; code?: string };
    const phone = normalizePhone(body.phone);
    const code = String(body.code ?? "").trim();

    if (!isPhone(phone)) return fail("יש להזין מספר טלפון ישראלי תקין", 400);
    if (!/^\d{4,6}$/.test(code)) return fail("הקוד כולל 4 עד 6 ספרות", 400);

    const client = getAdminClient();

    // The manager enters with the personal PIN
    const admin = await findAdmin(client, phone);
    if (admin) {
      await ensureBucket(client);
      const quarter = Math.floor(Date.now() / (15 * 60 * 1000));
      if (!(await claimAttempt(client, `pin-${phone}-${quarter}`, 10))) {
        return fail("יותר מדי ניסיונות. נסה שוב בעוד רבע שעה", 429);
      }
      return (await bcrypt.compare(code, admin.pin_hash))
        ? enter({ phone, role: "admin", version: 0 }, 30)
        : fail(WRONG, 401);
    }

    // Players enter with the one-time code
    const access = await readAccess(client, phone);
    if (!access?.active || !access.code) return fail(WRONG, 401);
    if (access.code.expires < Date.now()) {
      return fail("תוקף הקוד נגמר. בקש קוד חדש מהמנהל", 401);
    }

    const name = `code-${phone}-${access.code.id}`;
    if (!(await claimAttempt(client, name, 5))) {
      return fail("יותר מדי ניסיונות. בקש קוד חדש מהמנהל", 429);
    }
    const hash = hmac("code", `${phone}:${access.code.id}:${code}`);
    if (!sameText(hash, access.code.hash)) return fail(WRONG, 401);
    if (!(await claim(client, `${name}-used`))) {
      return fail("הקוד כבר נוצל. בקש קוד חדש מהמנהל", 401);
    }

    await writeAccess(client, phone, {
      ...access,
      code: null,
      lastLogin: Date.now(),
    });
    return enter({ phone, role: "player", version: access.version }, 90);
  } catch (error) {
    console.error("Tactics login error:", error);
    return fail("לא ניתן להיכנס כרגע. נסה שוב", 500);
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
