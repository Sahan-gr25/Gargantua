import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { services as defaultServices } from "@/lib/content";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import { serializeService } from "@/lib/service";
import ServiceModel from "@/models/Service";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const existingCount = await ServiceModel.countDocuments();
    if (existingCount > 0) {
      return NextResponse.json(
        { ok: false, error: "Services already exist." },
        { status: 409 }
      );
    }

    const docs = defaultServices.map((service, index) => ({
      title: service.title,
      description: service.description,
      icon: service.icon,
      tags: service.tags,
      displayOrder: index + 1,
      isActive: true,
    }));

    const inserted = await ServiceModel.insertMany(docs);

    await recordAdminActivity({
      admin: session,
      action: "service.seed",
      category: "service",
      targetType: "Service",
      summary: `Imported ${inserted.length} default official services`,
      request,
    });

    return NextResponse.json(
      {
        ok: true,
        services: inserted.map((doc) => serializeService(doc)),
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

    console.error("admin.services.seed.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to import default services." },
      { status: 500 }
    );
  }
}
