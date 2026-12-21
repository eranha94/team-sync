import { NextResponse } from "next/server";

import {
  type AdminClient,
  ensureBucket,
  fail,
  files,
  FOLDER,
  getAdminClient,
  getSession,
  listNames,
  readJson,
  writeJson,
} from "@/lib/tactics/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Every save writes a new file, so older versions remain as a backup.
const KEEP_VERSIONS = 20;
const MAX_BYTES = 200_000;
const TOP_KEYS = ["match", "names", "roles", "sys", "opp", "tips"];

// Keep only plain text, booleans and nested objects or lists of them.
function clean(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return value.slice(0, 2000);
  if (typeof value === "boolean") return value;
  if (depth > 7 || value === null || typeof value !== "object") {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => clean(item, depth + 1) ?? null);
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => /^[a-z0-9:-]{1,40}$/i.test(key))
      .map(([key, item]) => [key, clean(item, depth + 1)])
      .filter(([, item]) => item !== undefined)
  );
}

async function versions(client: AdminClient) {
  return (await listNames(client, FOLDER)).filter((name) =>
    /^\d+\.json$/.test(name)
  );
}

export async function GET() {
  try {
    const client = getAdminClient();
    const session = await getSession(client);
    if (!session) return fail("צריך להיכנס מחדש", 401);

    const [rev = ""] = await versions(client);
    const data = rev ? await readJson(client, `${FOLDER}/${rev}`) : {};

    return NextResponse.json(
      { success: true, rev, data, admin: session.role === "admin" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Load tactics error:", error);
    return fail("לא ניתן לטעון את הלוח כרגע", 500);
  }
}

export async function POST(request: Request) {
  try {
    const client = getAdminClient();
    const session = await getSession(client);
    if (session?.role !== "admin") return fail("העריכה פתוחה למנהל בלבד", 403);

    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BYTES) {
      return fail("יש יותר מדי טקסט לשמירה", 413);
    }

    const body = JSON.parse(text) as { rev?: string; data?: unknown };
    if (
      !body.data ||
      typeof body.data !== "object" ||
      Array.isArray(body.data)
    ) {
      return fail("הבקשה אינה תקינה", 400);
    }

    await ensureBucket(client);
    const saved = await versions(client);
    if ((saved[0] ?? "") !== (body.rev ?? "")) {
      return fail("הלוח עודכן ממקום אחר. טען אותו מחדש לפני השמירה", 409);
    }

    const data = Object.fromEntries(
      Object.entries(clean(body.data) as Record<string, unknown>).filter(
        ([key]) => TOP_KEYS.includes(key)
      )
    );
    const rev = `${Date.now()}.json`;
    await writeJson(client, `${FOLDER}/${rev}`, data);

    const old = saved.slice(KEEP_VERSIONS - 1);
    if (old.length) {
      await files(client).remove(old.map((name) => `${FOLDER}/${name}`));
    }

    return NextResponse.json({ success: true, rev, data });
  } catch (error) {
    console.error("Save tactics error:", error);
    return fail("אירעה שגיאה. נסה שוב", 500);
  }
}
