import { z } from "zod";

export const TEAM_DEPARTMENTS = [
  "Management",
  "Development",
  "Design",
  "Quality Assurance",
  "Marketing",
  "Other",
] as const;

export type TeamDepartment = (typeof TEAM_DEPARTMENTS)[number];

export interface TeamMemberDTO {
  id: string;
  fullName: string;
  slug: string;
  profileImage: string;
  profileImageKey?: string;
  jobTitle: string;
  department: string;
  shortBio: string;
  biography?: string;
  expertise: string[];
  responsibilities: string[];
  experience?: string;
  education?: string;
  socialLinks: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
  email?: string;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function slugifyName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val ? val : undefined))
  .refine(
    (val) => !val || /^https?:\/\/.+/i.test(val),
    "URL must start with http:// or https://"
  );

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val ? val.toLowerCase() : undefined))
  .refine(
    (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    "Please enter a valid email address."
  );

const stringArray = z
  .array(z.string().trim().min(1))
  .default([])
  .transform((items) => items.filter(Boolean));

export const teamMemberInputSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  slug: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? slugifyName(val) : "")),
  profileImage: z
    .string()
    .trim()
    .min(1, "Profile image is required.")
    .refine(
      (val) => /^https?:\/\/.+/i.test(val) || val.startsWith("/"),
      "Profile image must be a valid URL."
    ),
  profileImageKey: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? val : undefined)),
  jobTitle: z.string().trim().min(2, "Job title is required.").max(120),
  department: z.enum(TEAM_DEPARTMENTS).default("Other"),
  shortBio: z
    .string()
    .trim()
    .min(5, "Short bio is required.")
    .max(250, "Short bio must be 250 characters or fewer."),
  biography: z
    .string()
    .trim()
    .max(2000, "Biography must be 2000 characters or fewer.")
    .optional()
    .transform((val) => (val ? val : undefined)),
  expertise: stringArray,
  responsibilities: stringArray,
  experience: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((val) => (val ? val : undefined)),
  education: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((val) => (val ? val : undefined)),
  socialLinks: z
    .object({
      linkedin: optionalUrl,
      github: optionalUrl,
      portfolio: optionalUrl,
    })
    .default({ linkedin: undefined, github: undefined, portfolio: undefined }),
  email: optionalEmail,
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export type TeamMemberInput = z.infer<typeof teamMemberInputSchema>;

type RawTeamMember = {
  _id: { toString(): string };
  fullName: string;
  slug: string;
  profileImage: string;
  profileImageKey?: string;
  jobTitle: string;
  department?: string;
  shortBio: string;
  biography?: string;
  expertise?: string[];
  responsibilities?: string[];
  experience?: string;
  education?: string;
  socialLinks?: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
  email?: string;
  displayOrder?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export function serializeTeamMember(doc: RawTeamMember): TeamMemberDTO {
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    slug: doc.slug,
    profileImage: doc.profileImage,
    profileImageKey: doc.profileImageKey || undefined,
    jobTitle: doc.jobTitle,
    department: doc.department || "Other",
    shortBio: doc.shortBio,
    biography: doc.biography || undefined,
    expertise: Array.isArray(doc.expertise) ? doc.expertise : [],
    responsibilities: Array.isArray(doc.responsibilities)
      ? doc.responsibilities
      : [],
    experience: doc.experience || undefined,
    education: doc.education || undefined,
    socialLinks: {
      linkedin: doc.socialLinks?.linkedin || undefined,
      github: doc.socialLinks?.github || undefined,
      portfolio: doc.socialLinks?.portfolio || undefined,
    },
    email: doc.email || undefined,
    displayOrder: typeof doc.displayOrder === "number" ? doc.displayOrder : 0,
    isActive: doc.isActive !== false,
    isFeatured: Boolean(doc.isFeatured),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}
