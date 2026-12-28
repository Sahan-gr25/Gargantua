import { z } from "zod";
import type { ServiceIcon } from "@/lib/content";

export const SERVICE_ICONS: readonly ServiceIcon[] = [
  "web",
  "mobile",
  "ai",
  "cloud",
  "design",
  "custom",
] as const;

export const SERVICE_ICON_LABELS: Record<ServiceIcon, string> = {
  web: "Web / Software",
  mobile: "Mobile / Support",
  ai: "AI / Automation",
  cloud: "Cloud / Architecture",
  design: "Systems / Design",
  custom: "ERP / Integration",
};

export interface ServiceDTO {
  id: string;
  title: string;
  description: string;
  icon: ServiceIcon;
  tags: string[];
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const serviceInputSchema = z.object({
  title: z.string().trim().min(2, "Service title is required.").max(140),
  description: z
    .string()
    .trim()
    .min(5, "Service description is required.")
    .max(600, "Description must be 600 characters or fewer."),
  icon: z
    .enum(["web", "mobile", "ai", "cloud", "design", "custom"])
    .default("web"),
  tags: z
    .array(z.string().trim().min(1))
    .default([])
    .transform((items) => items.filter(Boolean)),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export type ServiceInput = z.infer<typeof serviceInputSchema>;

type RawService = {
  _id: { toString(): string };
  title: string;
  description: string;
  icon?: string;
  tags?: string[];
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

function isValidServiceIcon(icon?: string): icon is ServiceIcon {
  return Boolean(icon && (SERVICE_ICONS as readonly string[]).includes(icon));
}

export function serializeService(doc: RawService): ServiceDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    icon: isValidServiceIcon(doc.icon) ? doc.icon : "web",
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    displayOrder: typeof doc.displayOrder === "number" ? doc.displayOrder : 0,
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}
