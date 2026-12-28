import { NextResponse } from "next/server";
import { MongoConfigError, connectDB } from "@/lib/mongodb";
import { serializeProduct } from "@/lib/product";
import ProductModel from "@/models/Product";

export async function GET() {
  try {
    await connectDB();
    const products = await ProductModel.find({ isActive: true })
      .sort({ isFeatured: -1, displayOrder: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      ok: true,
      products: products.map((product) => serializeProduct(product)),
    });
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { ok: false, products: [], error: "Unable to load products." },
        { status: 503 }
      );
    }

    console.error("products.public.get.error", error);
    return NextResponse.json(
      { ok: false, products: [], error: "Unable to load products." },
      { status: 503 }
    );
  }
}
