import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  ACTIVITY_CATEGORIES,
  serializeAdminActivity,
} from "@/lib/admin-activity-types";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import AdminActivity from "@/models/AdminActivity";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const category = url.searchParams.get("category")?.trim() || "all";
  const search = url.searchParams.get("search")?.trim() || "";
  const limitParam = Number(url.searchParams.get("limit") || "100");
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(Math.trunc(limitParam), 1), 200)
    : 100;

  const filter: Record<string, unknown> = {};
  if (
    category !== "all" &&
    (ACTIVITY_CATEGORIES as readonly string[]).includes(category)
  ) {
    filter.category = category;
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { adminName: regex },
      { adminEmail: regex },
      { summary: regex },
      { targetLabel: regex },
      { action: regex },
    ];
  }

  try {
    await connectDB();

    const [items, total] = await Promise.all([
      AdminActivity.find(filter).sort({ createdAt: -1 }).limit(limit).lean(),
      AdminActivity.countDocuments(filter),
    ]);

    return NextResponse.json({
      ok: true,
      total,
      activities: items.map((item) => serializeAdminActivity(item)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.activities.get.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load activity log." },
      { status: 503 }
    );
  }
}
