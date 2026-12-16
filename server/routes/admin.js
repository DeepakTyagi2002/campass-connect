import express from "express";
import mongoose from "mongoose";
import { authenticateRequired, requireAdmin } from "../middleware/auth.js";
import Comment from "../models/Comment.js";
import Event from "../models/Event.js";
import Notice from "../models/Notice.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js";
import { sendBulkEventEmail } from "../utils/email.js";

const router = express.Router();

router.get("/metrics", authenticateRequired, requireAdmin, async (_req, res) => {
  const [total_events, total_registrations, total_comments, active_notices, verified_users] =
    await Promise.all([
      Event.countDocuments({}),
      Registration.countDocuments({}),
      Comment.countDocuments({}),
      Notice.countDocuments({ isActive: true }),
      User.countDocuments({ isVerified: true }),
    ]);

  return res.json({
    total_events,
    total_registrations,
    total_comments,
    active_notices,
    verified_users,
  });
});

router.get("/events/:eventId/attendees", authenticateRequired, requireAdmin, async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const regs = await Registration.find({ eventId }).sort({ registeredAt: -1 }).limit(500);
  return res.json(
    regs.map((r) => ({
      id: String(r._id),
      user_id: String(r.userId),
      name: r.userName,
      email: r.userEmail,
      department: r.department || "CSE",
      registered_at: r.registeredAt,
    }))
  );
});

function csvEscape(val) {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

router.get("/events/:eventId/export", authenticateRequired, requireAdmin, async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const event = await Event.findById(eventId);
  if (!event) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const regs = await Registration.find({ eventId }).sort({ registeredAt: -1 }).limit(2000);
  const header = ["S.No", "Name", "KIET ID / Email", "User ID", "Department", "Registered At"];
  const rows = regs.map((r, idx) => [
    idx + 1,
    r.userName,
    r.userEmail,
    String(r.userId),
    r.department || "CSE",
    new Date(r.registeredAt).toISOString(),
  ]);
  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
  const safeSlug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${safeSlug || "event"}-attendees.csv"`);
  return res.send(csv);
});

router.get("/registrations/export", authenticateRequired, requireAdmin, async (_req, res) => {
  const regs = await Registration.find({}).sort({ registeredAt: -1 }).limit(5000);
  const eventIds = [...new Set(regs.map((r) => String(r.eventId)))];
  const events = await Event.find({ _id: { $in: eventIds } });
  const eventMap = new Map(events.map((ev) => [String(ev._id), ev.title]));

  const header = ["S.No", "Event Title", "Name", "KIET ID / Email", "User ID", "Department", "Registered At"];
  const rows = regs.map((r, idx) => [
    idx + 1,
    eventMap.get(String(r.eventId)) || "Event",
    r.userName,
    r.userEmail,
    String(r.userId),
    r.department || "CSE",
    new Date(r.registeredAt).toISOString(),
  ]);
  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="all-registrations.csv"');
  return res.send(csv);
});

router.post("/events/:eventId/broadcast", authenticateRequired, requireAdmin, async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(404).json({ detail: "Event not found" });
  }
  const event = await Event.findById(eventId);
  if (!event) {
    return res.status(404).json({ detail: "Event not found" });
  }

  const { subject, message } = req.body || {};
  if (!subject || !message) {
    return res.status(400).json({ detail: "Subject and message are required" });
  }

  const regs = await Registration.find({ eventId }).limit(1000);
  const recipients = regs.map((r) => r.userEmail).filter(Boolean);
  if (!recipients.length) {
    return res.status(400).json({ detail: "No registered attendees for this event yet" });
  }

  const sentCount = await sendBulkEventEmail({
    recipients,
    eventTitle: event.title,
    subjectLine: String(subject).trim(),
    messageBody: String(message).trim(),
    eventId,
  });

  return res.json({
    message: `Broadcast sent to ${sentCount} registered @kiet.edu attendee(s).`,
    sent_count: sentCount,
  });
});

router.get("/comments", authenticateRequired, requireAdmin, async (_req, res) => {
  const comments = await Comment.find({}).sort({ createdAt: -1 }).limit(200);
  const eventIds = [...new Set(comments.map((c) => String(c.eventId)))];
  const events = await Event.find({ _id: { $in: eventIds } });
  const eventMap = new Map(events.map((ev) => [String(ev._id), ev.title]));

  return res.json(
    comments.map((c) => ({
      id: String(c._id),
      event_id: String(c.eventId),
      event_title: eventMap.get(String(c.eventId)) || "Event",
      author_name: c.authorName,
      author_email: c.authorEmail,
      author_role: c.authorRole,
      content: c.content,
      parent_id: c.parentId ? String(c.parentId) : null,
      created_at: c.createdAt,
    }))
  );
});

export default router;
