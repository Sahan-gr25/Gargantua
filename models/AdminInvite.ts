import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IAdminInvite extends Document {
  name: string;
  email: string;
  tokenHash: string;
  invitedBy: Types.ObjectId;
  invitedByEmail: string;
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AdminInviteSchema = new Schema<IAdminInvite>(
  {
    name: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invitedByEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "admin_invites",
  }
);

const AdminInvite: Model<IAdminInvite> =
  mongoose.models.AdminInvite ||
  mongoose.model<IAdminInvite>("AdminInvite", AdminInviteSchema);

export default AdminInvite;
