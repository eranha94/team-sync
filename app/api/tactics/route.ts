import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The board is one JSON document in a private Supabase Storage bucket.
// Every save writes a new file, so older versions remain as a backup.
// Preview deployments use their own folder and never touch the live board.
const BUCKET = "tactics";
const FOLDER =
  process.env.VERCEL_ENV === "production" ? "live" : "test";
const KEEP_VERSIONS = 20;
const MAX_BYTES = 200_000;

const TOP_KEYS = ["match", "names", "roles", "sys", "opp"];

type Body = {
  action?: "auth" | "save";
  adminPhone?: string;
  adminPin?: string;
  rev?: string;
  data?: unknown;
};

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("9725") && digits.length === 12) {
    return `0${digits.slice(3)}`;
  }

  return digits;
}

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase server configuration");
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

type AdminClient = ReturnType<typeof getAdminClient>;

function fail(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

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

async function ensureBucket(client: AdminClient) {
  const { data, error } = await client.storage.listBuckets();
  if (error) throw error;

  if (!data.some((bucket) => bucket.name === BUCKET)) {
    const { error: createError } = await client.storage.createBucket(
      BUCKET,
      { public: false }
    );
    if (createError) throw createError;
  }
}

async function listVersions(client: AdminClient) {
  const { data, error } = await client.storage
    .from(BUCKET)
    .list(FOLDER, {
      limit: 100,
      sortBy: { column: "name", order: "desc" },
    });

  if (error) {
    // Nothing has been saved yet
    if (/not found/i.test(error.message)) return [];
    throw error;
  }

  return data
    .map((file) => file.name)
    .filter((name) => /^\d+\.json$/.test(name));
}

async function readLatest(client: AdminClient) {
  const [name] = await listVersions(client);
  if (!name) return { rev: "", data: {} };

  const { data, error } = await client.storage
    .from(BUCKET)
    .download(`${FOLDER}/${name}`);
  if (error) throw error;

  return { rev: name, data: JSON.parse(await data.text()) };
}

export async function GET() {
  try {
    return NextResponse.json(
      { success: true, ...(await readLatest(getAdminClient())) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Load tactics error:", error);
    return fail("לא ניתן לטעון את הלוח כרגע", 500);
  }
}

export async function POST(request: Request) {
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BYTES) {
      return fail("יש יותר מדי טקסט לשמירה", 413);
    }

    const body = JSON.parse(text) as Body;
    const phone = normalizePhone(String(body.adminPhone ?? ""));
    const pin = String(body.adminPin ?? "").trim();

    if (!/^05\d{8}$/.test(phone) || !/^\d{4,6}$/.test(pin)) {
      return fail("יש להזין טלפון וקוד אישי תקינים", 400);
    }

    const client = getAdminClient();

    const { data: admin, error: adminError } = await client
      .from("members")
      .select("role, is_active, approval_status, pin_hash")
      .eq("phone", phone)
      .maybeSingle();
    if (adminError) throw adminError;

    const validAdmin =
      admin &&
      admin.role === "admin" &&
      admin.is_active &&
      admin.approval_status === "approved" &&
      admin.pin_hash &&
      (await bcrypt.compare(pin, admin.pin_hash));

    if (!validAdmin) return fail("אימות המנהל נכשל", 403);

    if (body.action === "auth") {
      const { data: members, error } = await client
        .from("members")
        .select("full_name")
        .eq("is_active", true)
        .order("full_name");
      if (error) throw error;

      return NextResponse.json({
        success: true,
        members: members.map((member) => member.full_name),
        ...(await readLatest(client)),
      });
    }

    if (
      body.action !== "save" ||
      !body.data ||
      typeof body.data !== "object" ||
      Array.isArray(body.data)
    ) {
      return fail("הבקשה אינה תקינה", 400);
    }

    await ensureBucket(client);
    const versions = await listVersions(client);

    if ((versions[0] ?? "") !== (body.rev ?? "")) {
      return fail(
        "הלוח עודכן ממקום אחר. טען אותו מחדש לפני השמירה",
        409
      );
    }

    const data = Object.fromEntries(
      Object.entries(clean(body.data) as Record<string, unknown>).filter(
        ([key]) => TOP_KEYS.includes(key)
      )
    );
    const rev = `${Date.now()}.json`;

    const { error: uploadError } = await client.storage
      .from(BUCKET)
      .upload(`${FOLDER}/${rev}`, JSON.stringify(data), {
        contentType: "application/json",
      });
    if (uploadError) throw uploadError;

    const old = versions.slice(KEEP_VERSIONS - 1);
    if (old.length) {
      await client.storage
        .from(BUCKET)
        .remove(old.map((name) => `${FOLDER}/${name}`));
    }

    return NextResponse.json({ success: true, rev, data });
  } catch (error) {
    console.error("Tactics route error:", error);
    return fail("אירעה שגיאה. נסה שוב", 500);
  }
}
