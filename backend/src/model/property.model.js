import mongoose from "mongoose";

const model3dSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    capturePreset: {
      type: String,
      enum: ["exterior_orbit", "interior_walkthrough", "full_tour"],
      default: "full_tour",
    },
    status: {
      type: String,
      enum: ["queued", "processing", "ready"],
      default: "queued",
    },
    photoCount: { type: Number, default: 0 },
    angles: { type: [String], default: [] },
    previewPhotos: { type: [String], default: [] },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, required: true, trim: true, maxlength: 140 },
    city: { type: String, required: true, trim: true, maxlength: 60 },
    category: {
      type: String,
      enum: ["Buy", "Rent", "Villa", "Commercial"],
      default: "Buy",
    },
    priceLabel: { type: String, required: true, trim: true, maxlength: 40 },
    priceValue: { type: Number, default: 0 },
    beds: { type: String, required: true, trim: true, maxlength: 30 },
    area: { type: String, required: true, trim: true, maxlength: 30 },
    furnishing: {
      type: String,
      enum: ["Unfurnished", "Semi-Furnished", "Fully Furnished", "Plug & Play"],
      default: "Semi-Furnished",
    },
    highlights: { type: [String], default: [] },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      formattedAddress: { type: String, trim: true, default: "" },
    },
    model3d: { type: model3dSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export default mongoose.model("Property", propertySchema);
