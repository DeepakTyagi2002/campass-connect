import express from "express";
import mongoose from "mongoose";
import {
  authenticateOptional,
  authenticateRequired,
  requireAdmin,
} from "../middleware/auth.js";
import { uploadBanner } from "../middleware/upload.js";
import Comment from "../models/Comment.js";
import Event, { ALLOWED_CATEGORIES } from "../models/Event.js";
import Registration from "../models/Registration.js";
import { sendRegistrationEmail } from "../utils/email.js";

const router = express.Router();

async function serializeEvent(event, currentUser = null) {
  const eventId = event._id;
  const registrationCount = await Registration.countDocuments({ eventId });
  let isRegistered = false;
  if (currentUser) {
    const existing = await Registration.findOne({ eventId, userId: currentUser._id });
    isRegistered = Boolean(existing);
  }

  return {
    id: String(event._id),
    title: event.title,
    description: event.description,
    category: event.category,
    organizer: event.organizer,
    organizer_email: event.organizerEmail,
    venue: event.venue,
    date_label: event.dateLabel,
    event_date: event.eventDate,
    time_label: event.timeLabel,
    fee: event.fee,
    capacity: event.capacity,
    banner_url: event.bannerUrl,
    registration_count: registrationCount,
    is_registered: isRegistered,
    created_by: event.createdBy ? String(event.createdBy) : "",
    created_at: event.createdAt,
  };
}

router.get("/", authenticateOptional, async (req, res) => {
  try {
    const { category, q } = req.query;
    const query = {};
    if (category && category !== "All") {
      query.category = category;
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim(), "i");
      query.$or = [
        { title: regex },
        { organizer: regex },
        { venue: regex },
        { description: regex },
        { category: regex },
      ];
    }

    const events = await Event.find(query).sort({ createdAt: -1 }).limit(100);
    const serialized = await Promise.all(events.map((ev) => serializeEvent(ev, req.user)));
    return res.json(serialized);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.get("/:id", authenticateOptional, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const event = await Event.findById(req.params.id);
  if (!event) {
    return res.status(404).json({ detail: "Event not found" });
  }
  return res.json(await serializeEvent(event, req.user));
});

router.post(
  "/",
  authenticateRequired,
  requireAdmin,
  uploadBanner.single("banner"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        category,
        organizer,
        organizer_email,
        venue,
        date_label,
        event_date,
        time_label,
        fee = "Free",
        capacity = 200,
      } = req.body || {};

      if (!ALLOWED_CATEGORIES.includes(category)) {
        return res.status(400).json({
          detail: `Category must be one of: ${ALLOWED_CATEGORIES.join(", ")}`,
        });
      }

      const bannerUrl = req.file ? `/uploads/${req.file.filename}` : "/uploads/default-event.svg";

      const created = await Event.create({
        title: String(title || "").trim(),
        description: String(description || "").trim(),
        category,
        organizer: String(organizer || "").trim(),
        organizerEmail: String(organizer_email || req.user.email).trim().toLowerCase(),
        venue: String(venue || "").trim(),
        dateLabel: String(date_label || "").trim(),
        eventDate: String(event_date || "").trim(),
        timeLabel: String(time_label || "").trim(),
        fee: String(fee || "Free").trim(),
        capacity: Math.max(1, Number(capacity) || 200),
        bannerUrl,
        createdBy: req.user._id,
      });

      return res.status(201).json(await serializeEvent(created, req.user));
    } catch (err) {
      return res.status(400).json({ detail: err.message });
    }
  }
);

router.put(
  "/:id",
  authenticateRequired,
  requireAdmin,
  uploadBanner.single("banner"),
  async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ detail: "Event not found" });
    }
    const existing = await Event.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "Event not found" });
    }

    const {
      title,
      description,
      category,
      organizer,
      organizer_email,
      venue,
      date_label,
      event_date,
      time_label,
      fee = "Free",
      capacity = 200,
    } = req.body || {};

    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        detail: `Category must be one of: ${ALLOWED_CATEGORIES.join(", ")}`,
      });
    }

    existing.title = String(title || "").trim();
    existing.description = String(description || "").trim();
    existing.category = category;
    existing.organizer = String(organizer || "").trim();
    existing.organizerEmail = String(organizer_email || existing.organizerEmail).trim().toLowerCase();
    existing.venue = String(venue || "").trim();
    existing.dateLabel = String(date_label || "").trim();
    existing.eventDate = String(event_date || "").trim();
    existing.timeLabel = String(time_label || "").trim();
    existing.fee = String(fee || "Free").trim();
    existing.capacity = Math.max(1, Number(capacity) || 200);
    if (req.file) {
      existing.bannerUrl = `/uploads/${req.file.filename}`;
    }

    await existing.save();
    return res.json(await serializeEvent(existing, req.user));
  }
);

router.delete("/:id", authenticateRequired, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const deleted = await Event.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ detail: "Event not found" });
  }
  await Registration.deleteMany({ eventId: req.params.id });
  await Comment.deleteMany({ eventId: req.params.id });
  return res.status(204).send();
});

router.post("/:id/register", authenticateRequired, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const event = await Event.findById(req.params.id);
  if (!event) {
    return res.status(404).json({ detail: "Event not found" });
  }

  const existing = await Registration.findOne({ eventId: event._id, userId: req.user._id });
  if (existing) {
    return res.status(409).json({ detail: "You are already registered for this event" });
  }

  const currentCount = await Registration.countDocuments({ eventId: event._id });
  if (currentCount >= event.capacity) {
    return res.status(400).json({ detail: "Event registration capacity reached" });
  }

  await Registration.create({
    eventId: event._id,
    userId: req.user._id,
    userName: req.user.name,
    userEmail: req.user.email,
    department: req.user.department || "CSE",
  });

  await sendRegistrationEmail({
    to: req.user.email,
    name: req.user.name,
    eventTitle: event.title,
    venue: event.venue,
    dateLabel: event.dateLabel,
    timeLabel: event.timeLabel,
    eventId: String(event._id),
  });

  return res.json({
    message: "Successfully registered for event. Confirmation email sent.",
    registration_count: currentCount + 1,
  });
});

router.delete("/:id/register", authenticateRequired, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const deleted = await Registration.findOneAndDelete({
    eventId: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    return res.status(404).json({ detail: "Registration not found" });
  }
  const currentCount = await Registration.countDocuments({ eventId: req.params.id });
  return res.json({
    message: "Registration cancelled.",
    registration_count: currentCount,
  });
});

export default router;
