import mongoose from "mongoose";

export const ALLOWED_CATEGORIES = [
  "Hackathons",
  "Cultural",
  "Workshops",
  "Sports",
  "Seminars",
];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, enum: ALLOWED_CATEGORIES, required: true },
    organizer: { type: String, required: true, trim: true },
    organizerEmail: { type: String, required: true, lowercase: true, trim: true },
    venue: { type: String, required: true, trim: true },
    dateLabel: { type: String, required: true, trim: true },
    eventDate: { type: String, required: true, trim: true },
    timeLabel: { type: String, required: true, trim: true },
    fee: { type: String, default: "Free", trim: true },
    capacity: { type: Number, default: 200, min: 1 },
    // Strictly local path string (e.g. /uploads/event-banner.jpg); never store binary/Base64 in MongoDB
    bannerUrl: { type: String, default: "/uploads/default-event.svg" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

export default mongoose.model("Event", eventSchema);
