import { useState } from "react";
import { X, Send } from "lucide-react";
import toast from "react-hot-toast";

// Comments-only popup. File attachments live in their own TaskAttachmentsModal
// so the two actions (discuss vs download) are clearly separate for the user.
const TaskCommentsModal = ({ task, onClose, onAddComment, currentUserId }) => {
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState(task.comments || []);
  const [sending, setSending] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSending(true);
    try {
      const updatedComments = await onAddComment(task._id, comment.trim());
      setComments(updatedComments);
      setComment("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add comment");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="card flex max-h-[85vh] w-full max-w-lg flex-col p-6">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">{task.title}</h2>
            {task.project && <p className="text-xs text-slate-500">{task.project.projectName}</p>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-100">
            <X size={20} />
          </button>
        </div>

        {task.description && (
          <div className="mb-4 rounded-lg bg-white/[0.03] p-3">
            <p className="mb-1 text-xs font-medium text-slate-500">Description</p>
            <p className="text-sm text-slate-300">{task.description}</p>
          </div>
        )}

        <div className="mb-3 flex-1 overflow-y-auto">
          <p className="mb-2 text-xs font-medium text-slate-500">
            Comments {comments.length > 0 && `(${comments.length})`}
          </p>
          {comments.length === 0 ? (
            <p className="text-sm text-slate-500">No comments yet. Ask a question or leave an update below.</p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => {
                const isMe = c.author === currentUserId || c.author?._id === currentUserId;
                return (
                  <div key={c._id} className={`rounded-lg p-3 ${isMe ? "bg-brand-purple/10" : "bg-white/[0.03]"}`}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        {c.authorName} <span className="text-slate-500 capitalize">({c.authorRole})</span>
                      </span>
                      <span className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-slate-200">{c.text}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2 border-t border-white/5 pt-4">
          <input
            className="input-field"
            placeholder="Add a comment or ask a question..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button type="submit" disabled={sending} className="btn-primary shrink-0 px-3">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default TaskCommentsModal;