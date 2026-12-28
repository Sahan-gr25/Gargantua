import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import {
  ADMIN_SESSION_COOKIE,
  AuthConfigError,
  adminLoginSchema,
  getSessionCookieOptions,
  signAdminToken,
} from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: firstIssue?.message ?? "Invalid login credentials." },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  try {
    await connectDB();

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordMatches = await user.comparePassword(password);
    if (!passwordMatches) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { ok: false, error: "This account has been deactivated." },
        { status: 403 }
      );
    }

    if (user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Admin access is required for this portal." },
        { status: 403 }
      );
    }

    const now = new Date();
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: now } });

    const sessionUser = {
      id: user._id.toString(),
      email: user.email,
      name: user.name || "Admin",
      role: user.role,
    };

    const token = await signAdminToken(sessionUser);

    await recordAdminActivity({
      admin: sessionUser,
      action: "login",
      category: "auth",
      targetType: "User",
      targetId: sessionUser.id,
      targetLabel: sessionUser.email,
      summary: `${sessionUser.name} signed in to the admin portal`,
      request,
    });

    const response = NextResponse.json({
      ok: true,
      user: {
        ...sessionUser,
        lastLoginAt: now.toISOString(),
      },
    });

    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      token,
      getSessionCookieOptions()
    );

    return response;
  } catch (error) {
    if (error instanceof MongoConfigError || error instanceof AuthConfigError) {
      return NextResponse.json(
        {
          ok: false,
          error: "Service is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    console.error("admin.login.error", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to sign in right now. Please try again later.",
      },
      { status: 503 }
    );
  }
}
