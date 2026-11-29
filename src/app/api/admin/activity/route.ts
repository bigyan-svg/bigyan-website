import { connection } from "next/server";
import { authorizeAdminRequest, noStoreJson } from "@/lib/admin-api";

export async function POST(request: Request) {
  await connection();
  const denied = await authorizeAdminRequest(request, true);
  if (denied) return denied;
  return noStoreJson({ ok: true }, { status: 200 });
}
