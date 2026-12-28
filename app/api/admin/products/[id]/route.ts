import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import {
  deriveEmblemCode,
  productInputSchema,
  serializeProduct,
  slugifyProductName,
} from "@/lib/product";
import ProductModel from "@/models/Product";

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
      { ok: false, error: "Invalid product ID." },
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

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: firstIssue?.message ?? "Invalid product details." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const slug = data.slug || slugifyProductName(data.name);

  try {
    await connectDB();

    const current = await ProductModel.findById(id);
    if (!current) {
      return NextResponse.json(
        { ok: false, error: "Product not found." },
        { status: 404 }
      );
    }

    if (slug !== current.slug) {
      const conflict = await ProductModel.findOne({
        slug,
        _id: { $ne: current._id },
      }).lean();
      if (conflict) {
        return NextResponse.json(
          {
            ok: false,
            error: `Another product already uses slug "${slug}".`,
          },
          { status: 409 }
        );
      }
    }

    current.name = data.name;
    current.slug = slug;
    current.eyebrow = data.eyebrow;
    current.headlineTop = data.headlineTop;
    current.headlineAccent = data.headlineAccent;
    current.description = data.description;
    current.objective = data.objective;
    current.focusTags = data.focusTags;
    current.emblemCode = data.emblemCode || deriveEmblemCode(data.name);
    current.emblemLabel = data.emblemLabel;
    current.primaryCtaLabel = data.primaryCtaLabel || `Discover ${data.name}`;
    current.primaryCtaHref = data.primaryCtaHref;
    current.secondaryCtaLabel =
      data.secondaryCtaLabel || `Contact Us About ${data.name}`;
    current.secondaryCtaHref = data.secondaryCtaHref;
    current.displayOrder = data.displayOrder;
    current.isActive = data.isActive;
    current.isFeatured = data.isFeatured;

    await current.save();

    await recordAdminActivity({
      admin: session,
      action: "product.update",
      category: "product",
      targetType: "Product",
      targetId: current._id.toString(),
      targetLabel: current.name,
      summary: `Updated product "${current.name}"`,
      details: { slug: current.slug, isActive: current.isActive },
      request,
    });

    return NextResponse.json({
      ok: true,
      product: serializeProduct(current),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.products.patch.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update product." },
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
      { ok: false, error: "Invalid product ID." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const deleted = await ProductModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Product not found." },
        { status: 404 }
      );
    }

    await recordAdminActivity({
      admin: session,
      action: "product.delete",
      category: "product",
      targetType: "Product",
      targetId: id,
      targetLabel: deleted.name,
      summary: `Removed product "${deleted.name}"`,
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

    console.error("admin.products.delete.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
