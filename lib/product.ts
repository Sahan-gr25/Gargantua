import { z } from "zod";

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  eyebrow: string;
  headlineTop: string;
  headlineAccent: string;
  description: string;
  objective: string;
  focusTags: string[];
  emblemCode: string;
  emblemLabel: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function slugifyProductName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const safeHref = z
  .string()
  .trim()
  .optional()
  .transform((val) => val || "#contact")
  .refine(
    (val) =>
      val.startsWith("#") ||
      val.startsWith("/") ||
      /^https?:\/\/.+/i.test(val),
    "Link must start with #, /, http://, or https://"
  );

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Product name is required.").max(100),
  slug: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? slugifyProductName(val) : "")),
  eyebrow: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((val) => val || "Our Product"),
  headlineTop: z.string().trim().min(2, "Primary headline is required.").max(160),
  headlineAccent: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((val) => val ?? ""),
  description: z
    .string()
    .trim()
    .min(5, "Product description is required.")
    .max(1000, "Description must be 1000 characters or fewer."),
  objective: z
    .string()
    .trim()
    .max(1000, "Objective must be 1000 characters or fewer.")
    .optional()
    .transform((val) => val ?? ""),
  focusTags: z
    .array(z.string().trim().min(1))
    .default([])
    .transform((items) => items.filter(Boolean)),
  emblemCode: z
    .string()
    .trim()
    .max(4, "Emblem code must be 4 characters or fewer.")
    .optional()
    .transform((val) => (val ? val.toUpperCase() : "")),
  emblemLabel: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((val) => (val ? val.toUpperCase() : "FINTECH ECOSYSTEM")),
  primaryCtaLabel: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((val) => val ?? ""),
  primaryCtaHref: safeHref,
  secondaryCtaLabel: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((val) => val ?? ""),
  secondaryCtaHref: safeHref,
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export type ProductInput = z.infer<typeof productInputSchema>;

type RawProduct = {
  _id: { toString(): string };
  name: string;
  slug: string;
  eyebrow?: string;
  headlineTop: string;
  headlineAccent?: string;
  description: string;
  objective?: string;
  focusTags?: string[];
  emblemCode?: string;
  emblemLabel?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  displayOrder?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export function deriveEmblemCode(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
  if (letters.length >= 2) return letters.slice(0, 3);
  return name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "PR";
}

export function serializeProduct(doc: RawProduct): ProductDTO {
  const name = doc.name;
  return {
    id: doc._id.toString(),
    name,
    slug: doc.slug,
    eyebrow: doc.eyebrow || "Our Product",
    headlineTop: doc.headlineTop,
    headlineAccent: doc.headlineAccent || "",
    description: doc.description,
    objective: doc.objective || "",
    focusTags: Array.isArray(doc.focusTags) ? doc.focusTags : [],
    emblemCode: doc.emblemCode || deriveEmblemCode(name),
    emblemLabel: doc.emblemLabel || "FINTECH ECOSYSTEM",
    primaryCtaLabel: doc.primaryCtaLabel || `Discover ${name}`,
    primaryCtaHref: doc.primaryCtaHref || "#contact",
    secondaryCtaLabel: doc.secondaryCtaLabel || `Contact Us About ${name}`,
    secondaryCtaHref: doc.secondaryCtaHref || "#contact",
    displayOrder: typeof doc.displayOrder === "number" ? doc.displayOrder : 0,
    isActive: doc.isActive !== false,
    isFeatured: Boolean(doc.isFeatured),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}
