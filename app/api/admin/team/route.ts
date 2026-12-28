import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import {
  serializeTeamMember,
  slugifyName,
  teamMemberInputSchema,
} from "@/lib/team-member";
import TeamMember from "@/models/TeamMember";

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
    const members = await TeamMember.find({})
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      ok: true,
      members: members.map((member) => serializeTeamMember(member)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.team.get.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load team members." },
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
  if (!slug) {
    return NextResponse.json(
      { ok: false, error: "A valid slug could not be generated from the name." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const existing = await TeamMember.findOne({ slug }).lean();
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          error: `A team member with slug "${slug}" already exists. Choose a different slug.`,
        },
        { status: 409 }
      );
    }

    const created = await TeamMember.create({
      ...data,
      slug,
    });

    await recordAdminActivity({
      admin: session,
      action: "team.create",
      category: "team",
      targetType: "TeamMember",
      targetId: created._id.toString(),
      targetLabel: created.fullName,
      summary: `Added team member "${created.fullName}" (${created.jobTitle})`,
      details: { department: created.department, slug: created.slug },
      request,
    });

    return NextResponse.json(
      { ok: true, member: serializeTeamMember(created) },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.team.post.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to save team member." },
      { status: 500 }
    );
  }
}
