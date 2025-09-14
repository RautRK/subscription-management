import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    priceNpr: { type: Number, required: true, min: 0 },
    billingInterval: {
      type: String,
      enum: ["monthly", "yearly"],
      required: true,
      default: "monthly",
    },
    subscriptionStart: {
      // optional ISO date string; used for billing alignment like ChatGPT Plus
      type: Date,
    },
    imageUrl: { type: String }, // public URL to the uploaded image
  },
  { timestamps: true }
);

export const Product = mongoose.model("Product", ProductSchema);
