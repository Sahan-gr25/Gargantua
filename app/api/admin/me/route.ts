import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  getAdminSession,
  getSessionCookieOptions,
} from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const user = await User.findById(session.id).lean();
    if (!user || !user.isActive || user.role !== "admin") {
      const response = NextResponse.json(
        { ok: false, authenticated: false },
        { status: 401 }
      );
      response.cookies.set(ADMIN_SESSION_COOKIE, "", getSessionCookieOptions(0));
      return response;
    }

    return NextResponse.json({
      ok: true,
      authenticated: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name || "Admin",
        role: user.role,
        lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      },
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.me.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to verify session right now." },
      { status: 503 }
    );
  }
}
