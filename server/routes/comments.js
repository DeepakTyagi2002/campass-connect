import express from "express";
import mongoose from "mongoose";
import { authenticateRequired } from "../middleware/auth.js";
import Comment from "../models/Comment.js";
import Event from "../models/Event.js";
import {
  sendCommentOrganizerEmail,
  sendReplyNotificationEmail,
} from "../utils/email.js";

const router = express.Router();

function serializeComment(doc) {
  return {
    id: String(doc._id),
    event_id: String(doc.eventId),
    user_id: String(doc.userId),
    author_name: doc.authorName,
    author_email: doc.authorEmail,
    author_role: doc.authorRole,
    content: doc.content,
    parent_id: doc.parentId ? String(doc.parentId) : null,
    created_at: doc.createdAt,
    replies: [],
  };
}

router.get("/events/:eventId/comments", async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(404).json({ detail: "Event not found" });
  }

  const docs = await Comment.find({ eventId }).sort({ createdAt: 1 }).limit(500);
  const nodes = new Map();
  const roots = [];

  for (const doc of docs) {
    const node = serializeComment(doc);
    nodes.set(node.id, node);
  }

  for (const node of nodes.values()) {
    if (node.parent_id && nodes.has(node.parent_id)) {
      nodes.get(node.parent_id).replies.push(node);
    } else {
      roots.push(node);
    }
  }

  roots.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return res.json(roots);
});

router.post("/events/:eventId/comments", authenticateRequired, async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(404).json({ detail: "Event not found" });
  }

  const event = await Event.findById(eventId);
  if (!event) {
    return res.status(404).json({ detail: "Event not found" });
  }

  const { content, parent_id = null } = req.body || {};
  if (!content || !String(content).trim()) {
    return res.status(400).json({ detail: "Comment content is required" });
  }

  let parentComment = null;
  if (parent_id) {
    if (!mongoose.isValidObjectId(parent_id)) {
      return res.status(400).json({ detail: "Invalid parent comment ID" });
    }
    parentComment = await Comment.findOne({ _id: parent_id, eventId });
    if (!parentComment) {
      return res.status(404).json({ detail: "Parent comment not found" });
    }
  }

  const created = await Comment.create({
    eventId,
    userId: req.user._id,
    authorName: req.user.name,
    authorEmail: req.user.email,
    authorRole: req.user.role,
    content: String(content).trim(),
    parentId: parent_id || null,
  });

  if (parentComment) {
    if (parentComment.authorEmail !== req.user.email) {
      await sendReplyNotificationEmail({
        parentAuthorEmail: parentComment.authorEmail,
        parentAuthorName: parentComment.authorName,
        replierName: req.user.name,
        replierEmail: req.user.email,
        eventTitle: event.title,
        replyText: created.content,
        eventId,
      });
    }
  } else if (event.organizerEmail && event.organizerEmail !== req.user.email) {
    await sendCommentOrganizerEmail({
      organizerEmail: event.organizerEmail,
      eventTitle: event.title,
      commenterName: req.user.name,
      commenterEmail: req.user.email,
      commentText: created.content,
      eventId,
    });
  }

  return res.status(201).json(serializeComment(created));
});

router.delete("/comments/:commentId", authenticateRequired, async (req, res) => {
  const { commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) {
    return res.status(404).json({ detail: "Comment not found" });
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    return res.status(404).json({ detail: "Comment not found" });
  }

  const isOwner = String(comment.userId) === String(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ detail: "You can only delete your own comments" });
  }

  await Comment.findByIdAndDelete(commentId);
  await Comment.deleteMany({ parentId: commentId });
  return res.status(204).send();
});

export default router;
