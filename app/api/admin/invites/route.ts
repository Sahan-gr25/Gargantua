import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import {
  INVITE_TTL_MS,
  createAdminInviteSchema,
  generateInviteToken,
  resolveAppOrigin,
  sendAdminInviteEmail,
} from "@/lib/admin-invite";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import AdminInvite from "@/models/AdminInvite";
import User from "@/models/User";

function computeInviteStatus(invite: {
  usedAt?: Date | null;
  revokedAt?: Date | null;
  expiresAt: Date;
}): "pending" | "accepted" | "expired" | "revoked" {
  if (invite.usedAt) return "accepted";
  if (invite.revokedAt) return "revoked";
  if (new Date(invite.expiresAt).getTime() <= Date.now()) return "expired";
  return "pending";
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    await connectDB();

    const [admins, invites] = await Promise.all([
      User.find({ role: "admin" }).sort({ createdAt: 1 }).lean(),
      AdminInvite.find({}).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    return NextResponse.json({
      ok: true,
      admins: admins.map((admin) => ({
        id: admin._id.toString(),
        name: admin.name || "Admin",
        email: admin.email,
        isActive: admin.isActive !== false,
        lastLoginAt: admin.lastLoginAt ? admin.lastLoginAt.toISOString() : null,
        createdAt: admin.createdAt ? admin.createdAt.toISOString() : null,
      })),
      invites: invites.map((invite) => ({
        id: invite._id.toString(),
        name: invite.name || "",
        email: invite.email,
        invitedByEmail: invite.invitedByEmail,
        status: computeInviteStatus(invite),
        expiresAt: invite.expiresAt.toISOString(),
        usedAt: invite.usedAt ? invite.usedAt.toISOString() : null,
        revokedAt: invite.revokedAt ? invite.revokedAt.toISOString() : null,
        createdAt: invite.createdAt ? invite.createdAt.toISOString() : null,
      })),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.invites.get.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load invitations." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }

  const parsed = createAdminInviteSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: firstIssue?.message ?? "Invalid invitation details." },
      { status: 400 }
    );
  }

  const { name, email } = parsed.data;

  try {
    await connectDB();

    const existingAdmin = await User.findOne({ email }).lean();
    if (existingAdmin && existingAdmin.role === "admin" && existingAdmin.isActive) {
      return NextResponse.json(
        {
          ok: false,
          error: "An active administrator with this email address already exists.",
        },
        { status: 409 }
      );
    }

    const now = new Date();
    // Revoke any older unused invitations for this email so only the latest link works
    await AdminInvite.updateMany(
      { email, usedAt: null, revokedAt: null },
      { $set: { revokedAt: now } }
    );

    const { rawToken, tokenHash } = generateInviteToken();
    const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);

    const created = await AdminInvite.create({
      name,
      email,
      tokenHash,
      invitedBy: session.id,
      invitedByEmail: session.email,
      expiresAt,
    });

    const origin = resolveAppOrigin(request);
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const inviteUrl = `${origin}${basePath}/admin/invite?token=${encodeURIComponent(rawToken)}`;

    const { emailSent } = await sendAdminInviteEmail({
      to: email,
      recipientName: name,
      inviterName: session.name || session.email,
      inviteUrl,
      expiresAt,
    });

    await recordAdminActivity({
      admin: session,
      action: "invite.create",
      category: "invite",
      targetType: "AdminInvite",
      targetId: created._id.toString(),
      targetLabel: email,
      summary: `Invited ${name ? `${name} (${email})` : email} as an administrator`,
      details: { emailSent, expiresAt: expiresAt.toISOString() },
      request,
    });

    return NextResponse.json(
      {
        ok: true,
        emailSent,
        inviteUrl,
        invite: {
          id: created._id.toString(),
          name: created.name || "",
          email: created.email,
          invitedByEmail: created.invitedByEmail,
          status: "pending" as const,
          expiresAt: created.expiresAt.toISOString(),
          usedAt: null,
          revokedAt: null,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.invites.post.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to create invitation right now." },
      { status: 500 }
    );
  }
}
