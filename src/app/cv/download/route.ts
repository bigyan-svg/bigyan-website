import { NextResponse } from "next/server";
import { CV_FILE_PATH } from "@/lib/profile";
import { getCmsContent } from "@/lib/cms-content";

export async function GET(request: Request) {
  const content = await getCmsContent();
  const fileUrl = content.cv.currentUrl || CV_FILE_PATH;
  const destination = new URL(fileUrl, request.url);

  return NextResponse.redirect(destination, {
    status: 302,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}
