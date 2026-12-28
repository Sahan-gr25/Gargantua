import mongoose, { Document, Model, Schema } from "mongoose";

export interface IService extends Document {
  title: string;
  description: string;
  icon: "web" | "mobile" | "ai" | "cloud" | "design" | "custom";
  tags: string[];
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    icon: {
      type: String,
      enum: ["web", "mobile", "ai", "cloud", "design", "custom"],
      default: "web",
    },
    tags: {
      type: [String],
      default: [],
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const ServiceModel: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);

export default ServiceModel;
