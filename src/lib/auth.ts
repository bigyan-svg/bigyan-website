import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_INACTIVITY_MS,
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
export { ADMIN_SESSION_INACTIVITY_MS } from "./admin-credentials";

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
    maxAge: ADMIN_SESSION_INACTIVITY_MS / 1000,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSessionStatus()) !== null;
}

export async function getAdminSessionStatus(): Promise<{
  email: string;
  sessionVersion: number;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!session || !configuredEmail || session.email.trim().toLowerCase() !== configuredEmail) {
    return null;
  }

  const credential = await db.orm.public.AdminCredential
    .select("sessionVersion")
    .where({ email: configuredEmail })
    .first();
  if (session.sessionVersion !== (credential?.sessionVersion ?? 0)) return null;
  return session;
}

export async function renewAdminSessionCookie(): Promise<boolean> {
  const session = await getAdminSessionStatus();
  if (!session) {
    await clearAdminSessionCookie();
    return false;
  }

  const cookieStore = await cookies();
  const token = createSessionToken(
    session.email,
    session.sessionVersion,
    Date.now()
  );
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_INACTIVITY_MS / 1000,
  });
  return true;
}

export async function invalidateAdminSession(): Promise<void> {
  const session = await getAdminSessionStatus();
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (session && configuredEmail) {
    const credential = await db.orm.public.AdminCredential
      .select("sessionVersion")
      .where({ email: configuredEmail })
      .first();
    if (credential && session.sessionVersion === credential.sessionVersion) {
      await db.orm.public.AdminCredential
        .where({ email: configuredEmail })
        .update({ sessionVersion: credential.sessionVersion + 1 });
    }
  }
  await clearAdminSessionCookie();
}