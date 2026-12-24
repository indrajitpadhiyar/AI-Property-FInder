import mongoose from "mongoose";

const idVerificationSchema = new mongoose.Schema(
  {
    idType: {
      type: String,
      enum: ["aadhaar", "pan", "passport", "driving_license", ""],
      default: "",
    },
    idNumberLast4: { type: String, default: "" },
    status: {
      type: String,
      enum: ["unverified", "pending", "verified"],
      default: "unverified",
    },
    submittedAt: { type: Date },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String, default: "" },
    authProvider: { type: String, enum: ["local", "google"], default: "local" },
    phone: { type: String, trim: true, default: "" },
    isPhoneVerified: { type: Boolean, default: false },
    phoneVerifiedAt: { type: Date, default: null },
    e2eePublicKey: { type: String, default: "" },
    idVerification: { type: idVerificationSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
