import mongoose, { Document, Model, Schema } from "mongoose";

export interface IProduct extends Document {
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
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    eyebrow: {
      type: String,
      trim: true,
      default: "Our Product",
      maxlength: 80,
    },
    headlineTop: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    headlineAccent: {
      type: String,
      trim: true,
      default: "",
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    objective: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    focusTags: {
      type: [String],
      default: [],
    },
    emblemCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "PR",
      maxlength: 4,
    },
    emblemLabel: {
      type: String,
      trim: true,
      uppercase: true,
      default: "FINTECH ECOSYSTEM",
      maxlength: 80,
    },
    primaryCtaLabel: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    primaryCtaHref: {
      type: String,
      trim: true,
      default: "#contact",
      maxlength: 300,
    },
    secondaryCtaLabel: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    secondaryCtaHref: {
      type: String,
      trim: true,
      default: "#contact",
      maxlength: 300,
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

const ProductModel: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

export default ProductModel;
