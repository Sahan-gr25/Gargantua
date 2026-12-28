import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import AdminInvite from "@/models/AdminInvite";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { ok: false, error: "Invalid invitation ID." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const updated = await AdminInvite.findOneAndUpdate(
      { _id: id, usedAt: null, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Invitation not found or already closed." },
        { status: 404 }
      );
    }

    await recordAdminActivity({
      admin: session,
      action: "invite.revoke",
      category: "invite",
      targetType: "AdminInvite",
      targetId: id,
      targetLabel: updated.email,
      summary: `Revoked administrator invitation for ${updated.email}`,
      request,
    });

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.invites.delete.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to revoke invitation." },
      { status: 500 }
    );
  }
}
