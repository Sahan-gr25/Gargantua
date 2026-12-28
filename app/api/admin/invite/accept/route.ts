import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import {
  acceptAdminInviteSchema,
  hashInviteToken,
} from "@/lib/admin-invite";
import {
  ADMIN_SESSION_COOKIE,
  AuthConfigError,
  getSessionCookieOptions,
  signAdminToken,
} from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import AdminInvite from "@/models/AdminInvite";
import User from "@/models/User";

const INVALID_MESSAGE =
  "This invitation link is invalid, has already been used, or has expired.";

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

  const parsed = acceptAdminInviteSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: firstIssue?.message ?? "Please check your details." },
      { status: 400 }
    );
  }

  const { token, name, password } = parsed.data;

  try {
    await connectDB();

    const now = new Date();
    const tokenHash = hashInviteToken(token);

    // Atomically mark the one-time invite as used so it can never be reused
    const invite = await AdminInvite.findOneAndUpdate(
      {
        tokenHash,
        usedAt: null,
        revokedAt: null,
        expiresAt: { $gt: now },
      },
      { $set: { usedAt: now } },
      { new: true }
    );

    if (!invite) {
      return NextResponse.json(
        { ok: false, error: INVALID_MESSAGE },
        { status: 410 }
      );
    }

    let user = await User.findOne({ email: invite.email }).select("+password");
    if (user) {
      user.name = name;
      user.password = password;
      user.role = "admin";
      user.isActive = true;
      user.lastLoginAt = now;
      await user.save();
    } else {
      user = await User.create({
        name,
        email: invite.email,
        password,
        role: "admin",
        isActive: true,
        lastLoginAt: now,
      });
    }

    const sessionUser = {
      id: user._id.toString(),
      email: user.email,
      name: user.name || "Admin",
      role: user.role,
    };

    const jwtToken = await signAdminToken(sessionUser);

    await recordAdminActivity({
      admin: sessionUser,
      action: "invite.accept",
      category: "invite",
      targetType: "User",
      targetId: sessionUser.id,
      targetLabel: sessionUser.email,
      summary: `${sessionUser.name} activated their administrator account via invitation`,
      details: { invitedByEmail: invite.invitedByEmail },
      request,
    });

    const response = NextResponse.json(
      {
        ok: true,
        user: {
          ...sessionUser,
          lastLoginAt: now.toISOString(),
        },
      },
      { status: 201 }
    );

    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      jwtToken,
      getSessionCookieOptions()
    );

    return response;
  } catch (error) {
    if (error instanceof MongoConfigError || error instanceof AuthConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.invite.accept.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to complete account setup right now." },
      { status: 500 }
    );
  }
}
