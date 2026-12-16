import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  userEmail: { type: String, required: true, lowercase: true },
  department: { type: String, default: "CSE" },
  registeredAt: { type: Date, default: Date.now },
});

registrationSchema.index({ eventId: 1, userId: 1 }, { unique: true });

export default mongoose.model("Registration", registrationSchema);
