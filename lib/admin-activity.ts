import type { AdminSessionUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import AdminActivity, { type ActivityCategory } from "@/models/AdminActivity";

function extractRequestMeta(request?: Request): {
  ipAddress?: string;
  userAgent?: string;
} {
  if (!request) return {};

  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || vercelIp?.trim();
  const rawAgent = request.headers.get("user-agent")?.trim();

  return {
    ipAddress: rawIp ? rawIp.slice(0, 80) : undefined,
    userAgent: rawAgent ? rawAgent.slice(0, 240) : undefined,
  };
}

export async function recordAdminActivity(params: {
  admin: Pick<AdminSessionUser, "id" | "name" | "email">;
  action: string;
  category: ActivityCategory;
  summary: string;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  details?: Record<string, unknown>;
  request?: Request;
}): Promise<void> {
  try {
    await connectDB();
    const meta = extractRequestMeta(params.request);

    await AdminActivity.create({
      adminId: params.admin.id,
      adminName: params.admin.name || "Admin",
      adminEmail: params.admin.email.toLowerCase(),
      action: params.action,
      category: params.category,
      targetType: params.targetType,
      targetId: params.targetId,
      targetLabel: params.targetLabel,
      summary: params.summary,
      details: params.details,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  } catch (error) {
    // Activity logging is best-effort and must never break admin operations
    console.error("admin.activity.record.error", error);
  }
}
