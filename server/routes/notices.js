import express from "express";
import mongoose from "mongoose";
import {
  authenticateOptional,
  authenticateRequired,
  requireAdmin,
} from "../middleware/auth.js";
import Notice from "../models/Notice.js";

const router = express.Router();
const PRIORITY_RANK = { Urgent: 0, Academic: 1, General: 2 };

function serializeNotice(doc) {
  return {
    id: String(doc._id),
    title: doc.title,
    content: doc.content,
    priority: doc.priority,
    is_active: Boolean(doc.isActive),
    author_name: doc.authorName || "Admin",
    author_email: doc.authorEmail || "",
    created_at: doc.createdAt,
  };
}

router.get("/", authenticateOptional, async (req, res) => {
  const includeInactive = req.query.include_inactive === "true";
  const query = {};
  if (!(includeInactive && req.user && req.user.role === "admin")) {
    query.isActive = true;
  }

  const docs = await Notice.find(query).sort({ createdAt: -1 }).limit(100);
  docs.sort((a, b) => (PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2));
  return res.json(docs.map(serializeNotice));
});

router.post("/", authenticateRequired, requireAdmin, async (req, res) => {
  try {
    const { title, content, priority = "General", is_active = true } = req.body || {};
    const created = await Notice.create({
      title: String(title || "").trim(),
      content: String(content || "").trim(),
      priority,
      isActive: Boolean(is_active),
      authorName: req.user.name,
      authorEmail: req.user.email,
    });
    return res.status(201).json(serializeNotice(created));
  } catch (err) {
    return res.status(400).json({ detail: err.message });
  }
});

router.put("/:id", authenticateRequired, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ detail: "Notice not found" });
  }
  const existing = await Notice.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ detail: "Notice not found" });
  }

  const { title, content, priority = "General", is_active = true } = req.body || {};
  existing.title = String(title || "").trim();
  existing.content = String(content || "").trim();
  existing.priority = priority;
  existing.isActive = Boolean(is_active);
  await existing.save();

  return res.json(serializeNotice(existing));
});

router.delete("/:id", authenticateRequired, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ detail: "Notice not found" });
  }
  const deleted = await Notice.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ detail: "Notice not found" });
  }
  return res.status(204).send();
});

export default router;
