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
    const products = await ProductModel.find({})
      .sort({ isFeatured: -1, displayOrder: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      ok: true,
      products: products.map((product) => serializeProduct(product)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.products.get.error", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load products." },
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
  if (!slug) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid product name or slug." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const existing = await ProductModel.findOne({ slug }).lean();
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          error: `A product with slug "${slug}" already exists. Choose a different slug.`,
        },
        { status: 409 }
      );
    }

    const created = await ProductModel.create({
      ...data,
      slug,
      emblemCode: data.emblemCode || deriveEmblemCode(data.name),
      primaryCtaLabel: data.primaryCtaLabel || `Discover ${data.name}`,
      secondaryCtaLabel:
        data.secondaryCtaLabel || `Contact Us About ${data.name}`,
    });

    await recordAdminActivity({
      admin: session,
      action: "product.create",
      category: "product",
      targetType: "Product",
      targetId: created._id.toString(),
      targetLabel: created.name,
      summary: `Added product "${created.name}"`,
      details: { slug: created.slug, isFeatured: created.isFeatured },
      request,
    });

    return NextResponse.json(
      { ok: true, product: serializeProduct(created) },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service is temporarily unavailable." },
        { status: 503 }
      );
    }

    console.error("admin.products.post.error", error);
    return NextResponse.json(
      { ok: false, error: "Failed to save product." },
      { status: 500 }
    );
  }
}
