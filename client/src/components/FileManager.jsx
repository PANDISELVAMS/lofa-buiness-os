import { useEffect, useState, useRef } from "react";
import { Paperclip, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import * as fileService from "../services/fileService";

const FileManager = ({ kind, id }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const fetchFiles = async () => {
    try {
      const res = await fileService.getFiles({ kind, id });
      setFiles(res.files);
    } catch (err) {
      // silent - files are supplementary
    }
  };

  useEffect(() => {
    fetchFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, id]);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      await fileService.uploadFile(file, kind, id);
      toast.success("File uploaded");
      fetchFiles();
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed. Check Cloudinary credentials.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDelete = async (fileId) => {
    if (!confirm("Delete this file?")) return;
    try {
      await fileService.deleteFile(fileId);
      toast.success("File deleted");
      fetchFiles();
    } catch (err) {
      toast.error("Failed to delete file");
    }
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium text-slate-300">Documents</h2>
        <label className="btn-secondary cursor-pointer text-xs">
          <Upload size={13} /> {uploading ? "Uploading..." : "Upload"}
          <input ref={inputRef} type="file" className="hidden" onChange={handleFileSelect} disabled={uploading} />
        </label>
      </div>
      {files.length === 0 ? (
        <p className="text-sm text-slate-500">No documents uploaded yet.</p>
      ) : (
        <div className="space-y-2">
          {files.map((f) => (
            <div key={f._id} className="flex items-center justify-between rounded-lg bg-white/[0.03] p-2.5">
              <a href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-slate-300 hover:text-brand-purple">
                <Paperclip size={14} /> {f.name}
              </a>
              <button onClick={() => handleDelete(f._id)} className="text-slate-500 hover:text-red-400">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FileManager;
