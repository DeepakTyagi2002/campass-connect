import { useState } from "react";
import { MessageSquare, Reply, Send, Trash2 } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

function CommentItem({ comment, eventId, onRefresh, depth = 0 }) {
  const { user, openAuthModal } = useAuth();
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canDelete = user && (user.id === comment.user_id || user.role === "admin");

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/api/events/${eventId}/comments`, {
        content: replyText.trim(),
        parent_id: comment.id,
      });
      setReplyText("");
      setReplying(false);
      onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    await api.delete(`/api/comments/${comment.id}`);
    onRefresh();
  };

  return (
    <div className={`${depth > 0 ? "ml-6 border-l-2 border-[#EBEBEB] pl-4 sm:ml-10" : ""}`}>
      <div className="rounded-2xl border border-[#EBEBEB] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#222222] text-xs font-bold text-white">
              {comment.author_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#222222]">{comment.author_name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    comment.author_role === "admin"
                      ? "bg-[#FFF0F3] text-[#FF385C]"
                      : "bg-[#F7F7F7] text-[#717171]"
                  }`}
                >
                  {comment.author_role}
                </span>
              </div>
              <p className="text-xs text-[#717171]">{comment.author_email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#717171]">
              {new Date(comment.created_at).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                title="Delete comment"
                className="rounded-lg p-1.5 text-[#717171] transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#222222]">{comment.content}</p>

        {depth === 0 && (
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal("login");
                  return;
                }
                setReplying((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#717171] hover:text-[#FF385C]"
            >
              <Reply className="h-3.5 w-3.5" />
              Reply
            </button>
          </div>
        )}

        {replying && (
          <form onSubmit={handleReplySubmit} className="mt-3 flex gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${comment.author_name} (email alert will be sent)...`}
              className="flex-1 rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm focus:border-[#222222] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF385C] px-4 py-2 text-xs font-bold text-white hover:bg-[#E00B41] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </form>
        )}
      </div>

      {comment.replies?.length > 0 && (
        <div className="mt-3 space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              eventId={eventId}
              onRefresh={onRefresh}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DiscussionThread({ eventId, comments, onRefresh }) {
  const { user, openAuthModal } = useAuth();
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/api/events/${eventId}/comments`, {
        content: content.trim(),
      });
      setContent("");
      onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="discussion" className="mt-10 border-t border-[#EBEBEB] pt-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#222222]">
            <MessageSquare className="h-5 w-5 text-[#FF385C]" />
            Discussion & Q&A
          </h2>
          <p className="mt-1 text-sm text-[#717171]">
            Ask questions or connect with organizers. New comments & replies send instant @kiet.edu email alerts.
          </p>
        </div>
      </div>

      {/* New Comment Form */}
      <form onSubmit={handleSubmit} className="mt-5 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] p-4">
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={
            user
              ? `Ask a question or leave a comment as ${user.name} (${user.email})...`
              : "Sign in with your @kiet.edu email to join the discussion..."
          }
          className="w-full rounded-xl border border-[#DDDDDD] bg-white p-3 text-sm focus:border-[#222222] focus:outline-none"
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-[#717171]">
            Verified @kiet.edu students & admins only
          </span>
          {user ? (
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Posting..." : "Post Comment"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-black"
            >
              Sign in to Comment
            </button>
          )}
        </div>
      </form>

      {/* Thread List */}
      <div className="mt-6 space-y-4">
        {comments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DDDDDD] p-8 text-center">
            <p className="text-sm font-medium text-[#717171]">
              No questions yet. Start the conversation!
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              eventId={eventId}
              onRefresh={onRefresh}
            />
          ))
        )}
      </div>
    </section>
  );
}
