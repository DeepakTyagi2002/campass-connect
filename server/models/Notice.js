import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    priority: { type: String, enum: ["Urgent", "Academic", "General"], default: "General" },
    isActive: { type: Boolean, default: true },
    authorName: { type: String, default: "Admin" },
    authorEmail: { type: String, default: "" },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

export default mongoose.model("Notice", noticeSchema);
