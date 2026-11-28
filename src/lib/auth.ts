import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
  createSessionToken,
  verifySessionToken,
} from "./admin-credentials";
import { db } from "@/prisma/db";
export {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
} from "./admin-credentials";

export async function setAdminSessionCookie(
  email: string,
  sessionVersion: number
): Promise<void> {
  const cookieStore = await cookies();
  const token = createSessionToken(email, sessionVersion);

  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_MS / 1000,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!session || !configuredEmail || session.email.trim().toLowerCase() !== configuredEmail) {
    return false;
  }

  const credential = await db.orm.public.AdminCredential
    .select("sessionVersion")
    .where({ email: configuredEmail })
    .first();
  return session.sessionVersion === (credential?.sessionVersion ?? 0);
}