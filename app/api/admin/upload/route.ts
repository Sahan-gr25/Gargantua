import { NextResponse } from "next/server";
import { recordAdminActivity } from "@/lib/admin-activity";
import { getAdminSession } from "@/lib/auth";
import {
  UploadThingConfigError,
  uploadImageToUploadThing,
} from "@/lib/uploadthing";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid upload request." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "Image file is required." },
      { status: 400 }
    );
  }

  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { ok: false, error: "Only image files (PNG, JPG, WebP, etc.) are allowed." },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Image must be 4 MB or smaller." },
      { status: 400 }
    );
  }

  try {
    const uploaded = await uploadImageToUploadThing(file);

    await recordAdminActivity({
      admin: session,
      action: "media.upload",
      category: "media",
      targetType: "Media",
      targetId: uploaded.key,
      targetLabel: file.name,
      summary: `Uploaded image "${file.name}"`,
      details: { fileSize: file.size, fileType: file.type },
      request,
    });

    return NextResponse.json({
      ok: true,
      url: uploaded.url,
      key: uploaded.key,
    });
  } catch (error) {
    if (error instanceof UploadThingConfigError) {
      return NextResponse.json(
        {
          ok: false,
          error: "Image upload is currently unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    console.error("admin.upload.error", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Image upload failed. Please try again.",
      },
      { status: 502 }
    );
  }
}
