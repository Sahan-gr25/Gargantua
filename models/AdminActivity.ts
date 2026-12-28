import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type ActivityCategory =
  | "auth"
  | "team"
  | "service"
  | "product"
  | "invite"
  | "media";

export interface IAdminActivity extends Document {
  adminId: Types.ObjectId;
  adminName: string;
  adminEmail: string;
  action: string;
  category: ActivityCategory;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  summary: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const AdminActivitySchema = new Schema<IAdminActivity>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    adminName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    adminEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: ["auth", "team", "service", "product", "invite", "media"],
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      trim: true,
      maxlength: 60,
    },
    targetId: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    targetLabel: {
      type: String,
      trim: true,
      maxlength: 180,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    details: {
      type: Schema.Types.Mixed,
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 240,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "admin_activities",
  }
);

AdminActivitySchema.index({ createdAt: -1 });

const AdminActivity: Model<IAdminActivity> =
  mongoose.models.AdminActivity ||
  mongoose.model<IAdminActivity>("AdminActivity", AdminActivitySchema);

export default AdminActivity;
