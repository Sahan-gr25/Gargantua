import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import { serializeService, serviceInputSchema } from "@/lib/service";
import ServiceModel from "@/models/Service";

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
      { ok: false, error: "Invalid service ID." },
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
    const updated = await ServiceModel.findByIdAndUpdate(
      id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Service not found." },
        { status: 404 }
      );
    }

    await recordAdminActivity({
      admin: session,
      action: "service.update",
      category: "service",
      targetType: "Service",
      targetId: updated._id.toString(),
      targetLabel: updated.title,
      summary: `Updated official service "${updated.title}"`,
      details: { isActive: updated.isActive, displayOrder: updated.displayOrder },
      request,
    });

    return NextResponse.json({
      ok: true,
      service: serializeService(updated),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.services.patch.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update service." },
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
      { ok: false, error: "Invalid service ID." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const deleted = await ServiceModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Service not found." },
        { status: 404 }
      );
    }

    await recordAdminActivity({
      admin: session,
      action: "service.delete",
      category: "service",
      targetType: "Service",
      targetId: id,
      targetLabel: deleted.title,
      summary: `Removed official service "${deleted.title}"`,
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

    console.error("admin.services.delete.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete service." },
      { status: 500 }
    );
  }
}
