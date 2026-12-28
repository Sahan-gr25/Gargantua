import mongoose, { Schema, Document, Model } from "mongoose";

export const TEAM_DEPARTMENTS = [
  "Management",
  "Development",
  "Design",
  "Quality Assurance",
  "Marketing",
  "Other",
] as const;

export type TeamDepartment = (typeof TEAM_DEPARTMENTS)[number];

export interface ITeamMember extends Document {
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

  createdAt: Date;
  updatedAt: Date;
}

const TeamMemberSchema = new Schema<ITeamMember>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    profileImage: {
      type: String,
      required: true,
    },

    profileImageKey: {
      type: String,
    },

    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    department: {
      type: String,
      enum: [
        "Management",
        "Development",
        "Design",
        "Quality Assurance",
        "Marketing",
        "Other",
      ],
      default: "Other",
    },

    shortBio: {
      type: String,
      required: true,
      maxlength: 250,
    },

    biography: {
      type: String,
      maxlength: 2000,
    },

    expertise: {
      type: [String],
      default: [],
    },

    responsibilities: {
      type: [String],
      default: [],
    },

    experience: {
      type: String,
    },

    education: {
      type: String,
    },

    socialLinks: {
      linkedin: String,
      github: String,
      portfolio: String,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    displayOrder: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const TeamMember: Model<ITeamMember> =
  mongoose.models.TeamMember ||
  mongoose.model<ITeamMember>("TeamMember", TeamMemberSchema);

export default TeamMember;
