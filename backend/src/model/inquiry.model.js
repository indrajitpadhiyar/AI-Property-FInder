import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ["user", "broker"], required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const inquirySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },
    buyerName: { type: String, trim: true, default: "" },
    buyerPhoto: { type: String, trim: true, default: "" },
    propertyId: { type: String, required: true, trim: true },
    propertyTitle: { type: String, required: true, trim: true, maxlength: 140 },
    propertyLocation: { type: String, trim: true, default: "" },
    propertyPrice: { type: String, trim: true, default: "" },
    brokerName: { type: String, required: true, trim: true, maxlength: 80 },
    brokerRole: { type: String, trim: true, default: "Verified Property Advisor" },
    brokerPhoto: { type: String, trim: true, default: "" },
    lastMessage: { type: String, trim: true, default: "" },
    unreadByOwner: { type: Number, default: 0 },
    unreadByUser: { type: Number, default: 0 },
    deletedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

inquirySchema.index({ user: 1, propertyId: 1 }, { unique: true });

export default mongoose.model("Inquiry", inquirySchema);
