import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import { serializeService, serviceInputSchema } from "@/lib/service";
import ServiceModel from "@/models/Service";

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
    const items = await ServiceModel.find({})
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      ok: true,
      services: items.map((item) => serializeService(item)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.services.get.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load services." },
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

  const parsed = serviceInputSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: firstIssue?.message ?? "Invalid service data." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const created = await ServiceModel.create(parsed.data);

    await recordAdminActivity({
      admin: session,
      action: "service.create",
      category: "service",
      targetType: "Service",
      targetId: created._id.toString(),
      targetLabel: created.title,
      summary: `Added official service "${created.title}"`,
      details: { isActive: created.isActive, displayOrder: created.displayOrder },
      request,
    });

    return NextResponse.json(
      { ok: true, service: serializeService(created) },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.services.post.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to create service." },
      { status: 500 }
    );
  }
}
