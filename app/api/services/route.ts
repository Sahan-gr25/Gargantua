import { NextResponse } from "next/server";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import { serializeService } from "@/lib/service";
import ServiceModel from "@/models/Service";

export async function GET() {
  try {
    await connectDB();
    const items = await ServiceModel.find({ isActive: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      ok: true,
      services: items.map((item) => serializeService(item)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, services: [], error: "Unable to load services." },
        { status: 503 }
      );
    }

    console.error("services.public.get.error", error);
    return NextResponse.json(
      { ok: false, services: [], error: "Unable to load services." },
      { status: 503 }
    );
  }
}
