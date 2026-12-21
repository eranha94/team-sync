import { randomBytes, randomInt } from "node:crypto";
import { NextResponse } from "next/server";

import { hmac } from "@/lib/tactics/session";
import {
  ensureBucket,
  fail,
  getAdminClient,
  getSession,
  isPhone,
  listAccess,
  normalizePhone,
  readAccess,
  writeAccess,
} from "@/lib/tactics/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CODE_LIFE = 24 * 60 * 60 * 1000;

async function adminOnly() {
  const client = getAdminClient();
  const session = await getSession(client);
  return session?.role === "admin" ? client : null;
}

export async function GET() {
  try {
    const client = await adminOnly();
    if (!client) return fail("הגישה פתוחה למנהל בלבד", 403);

    const [list, members] = await Promise.all([
      listAccess(client),
      client
        .from("members")
        .select("full_name, phone")
        .eq("is_active", true)
        .order("full_name"),
    ]);
    if (members.error) throw members.error;

    return NextResponse.json({
      success: true,
      people: list.map(({ phone, name, code, lastLogin }) => ({
        phone,
        name,
        lastLogin,
        waiting: Boolean(code && code.expires > Date.now()),
      })),
      members: members.data.map((member) => ({
        name: member.full_name,
        phone: normalizePhone(member.phone),
      })),
    });
  } catch (error) {
    console.error("List access error:", error);
    return fail("לא ניתן לטעון את רשימת הכניסות", 500);
  }
}

export async function POST(request: Request) {
  try {
    const client = await adminOnly();
    if (!client) return fail("הגישה פתוחה למנהל בלבד", 403);

    const body = (await request.json()) as {
      action?: string;
      phone?: string;
      name?: string;
    };
    const phone = normalizePhone(body.phone);
    if (!isPhone(phone)) return fail("יש להזין מספר טלפון ישראלי תקין", 400);

    await ensureBucket(client);
    const current = await readAccess(client, phone);

    if (body.action === "remove") {
      if (current) {
        await writeAccess(client, phone, {
          ...current,
          active: false,
          code: null,
          version: current.version + 1,
        });
      }
      return NextResponse.json({ success: true });
    }

    if (body.action !== "code") return fail("הבקשה אינה תקינה", 400);

    const name = String(body.name ?? current?.name ?? "").trim().slice(0, 40);
    if (!name) return fail("יש להזין שם", 400);

    const id = randomBytes(6).toString("hex");
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    await writeAccess(client, phone, {
      name,
      active: true,
      version: current?.version ?? 1,
      lastLogin: current?.lastLogin ?? null,
      code: {
        id,
        hash: hmac("code", `${phone}:${id}:${code}`),
        expires: Date.now() + CODE_LIFE,
      },
    });

    // The code is returned once and only its hash is stored
    return NextResponse.json({ success: true, name, phone, code });
  } catch (error) {
    console.error("Update access error:", error);
    return fail("הפעולה נכשלה. נסה שוב", 500);
  }
}
