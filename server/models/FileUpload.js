import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    type: { type: String, default: "" },
    size: { type: Number, default: 0 },
    relatedTo: {
      kind: { type: String, enum: ["client", "project", "profile", "general"], default: "general" },
      id: { type: mongoose.Schema.Types.ObjectId },
    },
  },
  { timestamps: true }
);

fileSchema.index({ organization: 1 });

export default mongoose.model("FileUpload", fileSchema);
