import { NextResponse } from "next/server";
import { hashInviteToken } from "@/lib/admin-invite";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import AdminInvite from "@/models/AdminInvite";

const INVALID_MESSAGE =
  "This invitation link is invalid, has already been used, or has expired.";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawToken = url.searchParams.get("token")?.trim() ?? "";

  if (rawToken.length < 16) {
    return NextResponse.json(
      { ok: false, error: INVALID_MESSAGE },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const tokenHash = hashInviteToken(rawToken);
    const invite = await AdminInvite.findOne({ tokenHash }).lean();

    if (
      !invite ||
      invite.usedAt ||
      invite.revokedAt ||
      new Date(invite.expiresAt).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { ok: false, error: INVALID_MESSAGE },
        { status: 410 }
      );
    }

    return NextResponse.json({
      ok: true,
      invite: {
        name: invite.name || "",
        email: invite.email,
        expiresAt: invite.expiresAt.toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.invite.verify.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to verify invitation right now." },
      { status: 503 }
    );
  }
}
