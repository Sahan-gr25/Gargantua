import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import {
  ADMIN_SESSION_COOKIE,
  getAdminSession,
  getSessionCookieOptions,
} from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session) {
    await recordAdminActivity({
      admin: session,
      action: "logout",
      category: "auth",
      targetType: "User",
      targetId: session.id,
      targetLabel: session.email,
      summary: `${session.name} signed out of the admin portal`,
      request,
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", getSessionCookieOptions(0));
  return response;
}
