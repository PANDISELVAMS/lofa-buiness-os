import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type: {
      type: String,
      enum: ["meeting", "task-reminder", "project-deadline", "other"],
      default: "meeting",
    },
    relatedProject: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    relatedTask: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
  },
  { timestamps: true }
);

eventSchema.index({ organization: 1 });

export default mongoose.model("Event", eventSchema);
