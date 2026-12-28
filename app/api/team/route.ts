import { NextResponse } from "next/server";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import { serializeTeamMember } from "@/lib/team-member";
import TeamMember from "@/models/TeamMember";

export async function GET() {
  try {
    await connectDB();
    const members = await TeamMember.find({ isActive: true })
      .sort({ isFeatured: -1, displayOrder: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      ok: true,
      members: members.map((member) => serializeTeamMember(member)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, members: [], error: "Unable to load team members." },
        { status: 503 }
      );
    }

    console.error("team.public.get.error", error);
    return NextResponse.json(
      { ok: false, members: [], error: "Unable to load team members." },
      { status: 503 }
    );
  }
}
