import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
  createSessionToken,
  verifySessionToken,
} from "./admin-credentials";
export {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
} from "./admin-credentials";

export async function setAdminSessionCookie(email: string): Promise<void> {
  const cookieStore = await cookies();
  const token = createSessionToken(email);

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
  return verifySessionToken(token) !== null;
}