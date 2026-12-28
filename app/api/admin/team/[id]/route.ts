import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import {
  serializeTeamMember,
  slugifyName,
  teamMemberInputSchema,
} from "@/lib/team-member";
import { deleteUploadThingFile } from "@/lib/uploadthing";
import TeamMember from "@/models/TeamMember";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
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
      { ok: false, error: "Invalid team member ID." },
      { status: 400 }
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

  const parsed = teamMemberInputSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: firstIssue?.message ?? "Invalid member data." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const slug = data.slug || slugifyName(data.fullName);

  try {
    await connectDB();

    const current = await TeamMember.findById(id);
    if (!current) {
      return NextResponse.json(
        { ok: false, error: "Team member not found." },
        { status: 404 }
      );
    }

    if (slug !== current.slug) {
      const conflict = await TeamMember.findOne({
        slug,
        _id: { $ne: current._id },
      }).lean();
      if (conflict) {
        return NextResponse.json(
          {
            ok: false,
            error: `Another team member already uses slug "${slug}".`,
          },
          { status: 409 }
        );
      }
    }

    const oldImageKey = current.profileImageKey;

    current.fullName = data.fullName;
    current.slug = slug;
    current.profileImage = data.profileImage;
    current.profileImageKey = data.profileImageKey;
    current.jobTitle = data.jobTitle;
    current.department = data.department;
    current.shortBio = data.shortBio;
    current.biography = data.biography;
    current.expertise = data.expertise;
    current.responsibilities = data.responsibilities;
    current.experience = data.experience;
    current.education = data.education;
    current.socialLinks = data.socialLinks;
    current.email = data.email;
    current.displayOrder = data.displayOrder;
    current.isActive = data.isActive;
    current.isFeatured = data.isFeatured;

    await current.save();

    if (oldImageKey && oldImageKey !== data.profileImageKey) {
      await deleteUploadThingFile(oldImageKey);
    }

    await recordAdminActivity({
      admin: session,
      action: "team.update",
      category: "team",
      targetType: "TeamMember",
      targetId: current._id.toString(),
      targetLabel: current.fullName,
      summary: `Updated team member "${current.fullName}" (${current.jobTitle})`,
      details: { department: current.department, isActive: current.isActive },
      request,
    });

    return NextResponse.json({
      ok: true,
      member: serializeTeamMember(current),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.team.patch.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update team member." },
      { status: 500 }
    );
  }
}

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
      { ok: false, error: "Invalid team member ID." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const deleted = await TeamMember.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Team member not found." },
        { status: 404 }
      );
    }

    if (deleted.profileImageKey) {
      await deleteUploadThingFile(deleted.profileImageKey);
    }

    await recordAdminActivity({
      admin: session,
      action: "team.delete",
      category: "team",
      targetType: "TeamMember",
      targetId: id,
      targetLabel: deleted.fullName,
      summary: `Removed team member "${deleted.fullName}"`,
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

    console.error("admin.team.delete.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete team member." },
      { status: 500 }
    );
  }
}
