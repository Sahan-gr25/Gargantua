import type { ActivityCategory } from "@/models/AdminActivity";

export const ACTIVITY_CATEGORIES = [
  "all",
  "auth",
  "team",
  "service",
  "product",
  "invite",
  "media",
] as const;

export type ActivityFilterCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityFilterCategory, string> = {
  all: "All",
  auth: "Sign In / Out",
  team: "Team",
  service: "Services",
  product: "Products",
  invite: "Invites",
  media: "Media",
};

export interface AdminActivityDTO {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  action: string;
  category: ActivityCategory;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  summary: string;
  ipAddress?: string;
  createdAt: string;
}

type RawActivity = {
  _id: { toString(): string };
  adminId: { toString(): string };
  adminName: string;
  adminEmail: string;
  action: string;
  category: ActivityCategory;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  summary: string;
  ipAddress?: string;
  createdAt: Date | string;
};

export function serializeAdminActivity(doc: RawActivity): AdminActivityDTO {
  return {
    id: doc._id.toString(),
    adminId: doc.adminId.toString(),
    adminName: doc.adminName,
    adminEmail: doc.adminEmail,
    action: doc.action,
    category: doc.category,
    targetType: doc.targetType || undefined,
    targetId: doc.targetId || undefined,
    targetLabel: doc.targetLabel || undefined,
    summary: doc.summary,
    ipAddress: doc.ipAddress || undefined,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}
