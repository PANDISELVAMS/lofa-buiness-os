import { useState, useRef } from "react";
import { X, Paperclip, Upload, Trash2, Download } from "lucide-react";
import toast from "react-hot-toast";

// Files-only popup. Kept separate from TaskCommentsModal so "view/download files"
// and "discuss the task" are two clearly distinct actions for the user.
//
// Props:
//   task                          - the task object (with .attachments)
//   onClose                       - close handler
//   canManageAttachments          - true for admin/manager (can upload/delete), false for employees (view/download only)
//   onUploadAttachment(id, file)  - optional, only needed if canManageAttachments
//   onDeleteAttachment(id, attId) - optional, only needed if canManageAttachments
const TaskAttachmentsModal = ({ task, onClose, canManageAttachments = false, onUploadAttachment, onDeleteAttachment }) => {
  const [attachments, setAttachments] = useState(task.attachments || []);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file || !onUploadAttachment) return;
    setUploading(true);
    try {
      const res = await onUploadAttachment(task._id, file);
      setAttachments(res.attachments);
      toast.success("File uploaded");
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (attachmentId) => {
    if (!onDeleteAttachment) return;
    try {
      const res = await onDeleteAttachment(task._id, attachmentId);
      setAttachments(res.attachments);
      toast.success("Attachment removed");
    } catch (err) {
      toast.error("Failed to remove attachment");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="card flex max-h-[80vh] w-full max-w-md flex-col p-6">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">{task.title}</h2>
            <p className="text-xs text-slate-500">Files attached to this task</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-100">
            <X size={20} />
          </button>
        </div>

        {canManageAttachments && (
          <label className="btn-secondary mb-4 w-full cursor-pointer justify-center text-xs">
            <Upload size={14} /> {uploading ? "Uploading..." : "Upload New File"}
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} disabled={uploading} />
          </label>
        )}

        <div className="flex-1 overflow-y-auto">
          {attachments.length === 0 ? (
            <p className="text-center text-sm text-slate-500">No files attached yet.</p>
          ) : (
            <div className="space-y-2">
              {attachments.map((a) => (
                <div key={a._id} className="flex items-center justify-between rounded-lg bg-white/[0.03] p-3">
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="flex min-w-0 items-center gap-2 text-sm text-slate-300 hover:text-brand-purple"
                  >
                    <Paperclip size={14} className="shrink-0" />
                    <span className="truncate">{a.name}</span>
                  </a>
                  <div className="flex shrink-0 items-center gap-2">
                    <a href={a.url} target="_blank" rel="noreferrer" download className="text-slate-400 hover:text-brand-purple" title="Download">
                      <Download size={14} />
                    </a>
                    {canManageAttachments && (
                      <button onClick={() => handleDelete(a._id)} className="text-slate-500 hover:text-red-400" title="Remove">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskAttachmentsModal;
