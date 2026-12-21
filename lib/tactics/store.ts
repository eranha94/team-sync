import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { readSession, SESSION_COOKIE, type Session } from "./session";

// Everything lives as small JSON files in one private Supabase Storage bucket.
// Preview deployments use their own folders and never touch the live site.
const BUCKET = "tactics";
export const FOLDER =
  process.env.VERCEL_ENV === "production" ? "live" : "test";

export type Access = {
  name: string;
  active: boolean;
  version: number;
  code: { id: string; hash: string; expires: number } | null;
  lastLogin: number | null;
};

export function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase server configuration");

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export type AdminClient = ReturnType<typeof getAdminClient>;

export const files = (client: AdminClient) => client.storage.from(BUCKET);

export function fail(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export function normalizePhone(value: unknown) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.startsWith("9725") && digits.length === 12
    ? `0${digits.slice(3)}`
    : digits;
}

export const isPhone = (value: string) => /^05\d{8}$/.test(value);

export async function ensureBucket(client: AdminClient) {
  const { data, error } = await client.storage.listBuckets();
  if (error) throw error;
  if (data.some((bucket) => bucket.name === BUCKET)) return;

  const { error: createError } = await client.storage.createBucket(BUCKET, {
    public: false,
  });
  if (createError) throw createError;
}

// Newest name first. A folder that does not exist yet is simply empty.
export async function listNames(client: AdminClient, folder: string) {
  const { data, error } = await files(client).list(folder, {
    limit: 500,
    sortBy: { column: "name", order: "desc" },
  });
  if (error) {
    if (/not found/i.test(error.message)) return [];
    throw error;
  }
  return data.map((file) => file.name);
}

export async function readJson<T>(client: AdminClient, path: string) {
  const { data, error } = await files(client).download(path);
  if (error) throw error;
  return JSON.parse(await data.text()) as T;
}

export async function writeJson(
  client: AdminClient,
  path: string,
  value: unknown
) {
  const { error } = await files(client).upload(path, JSON.stringify(value), {
    contentType: "application/json",
  });
  if (error) throw error;
}

// Creating a file that exists fails, so a name can be claimed only once.
// That makes attempt limits and one-time codes safe against parallel requests.
export async function claim(client: AdminClient, name: string) {
  const { error } = await files(client).upload(`${FOLDER}-claims/${name}`, "{}", {
    contentType: "application/json",
  });
  if (!error) return true;
  if (/exist|duplicate/i.test(error.message)) return false;
  throw error;
}

export async function claimAttempt(
  client: AdminClient,
  name: string,
  limit: number
) {
  for (let i = 1; i <= limit; i++) {
    if (await claim(client, `${name}-${i}`)) return true;
  }
  return false;
}

const accessFolder = (phone: string) => `${FOLDER}-access/${phone}`;

export async function readAccess(client: AdminClient, phone: string) {
  const [latest] = await listNames(client, accessFolder(phone));
  return latest
    ? readJson<Access>(client, `${accessFolder(phone)}/${latest}`)
    : null;
}

export async function writeAccess(
  client: AdminClient,
  phone: string,
  access: Access
) {
  const folder = accessFolder(phone);
  const old = await listNames(client, folder);
  await writeJson(
    client,
    `${folder}/${Date.now()}-${randomBytes(3).toString("hex")}.json`,
    access
  );
  if (old.length) {
    await files(client).remove(old.map((name) => `${folder}/${name}`));
  }
}

export async function listAccess(client: AdminClient) {
  const phones = (await listNames(client, `${FOLDER}-access`)).filter(isPhone);
  const list = await Promise.all(
    phones.map(async (phone) => ({
      phone,
      access: await readAccess(client, phone),
    }))
  );
  return list.flatMap(({ phone, access }) =>
    access?.active ? [{ phone, ...access }] : []
  );
}

export async function findAdmin(client: AdminClient, phone: string) {
  const { data, error } = await client
    .from("members")
    .select("full_name, role, is_active, approval_status, pin_hash")
    .eq("phone", phone)
    .maybeSingle();
  if (error) throw error;

  return data?.role === "admin" &&
    data.is_active &&
    data.approval_status === "approved" &&
    data.pin_hash
    ? data
    : null;
}

// Checks the cookie and that the person still has access right now.
export async function getSession(
  client: AdminClient
): Promise<Session | null> {
  const session = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;

  if (session.role === "admin") {
    return (await findAdmin(client, session.phone)) ? session : null;
  }

  const access = await readAccess(client, session.phone);
  return access?.active && access.version === session.version
    ? session
    : null;
}
