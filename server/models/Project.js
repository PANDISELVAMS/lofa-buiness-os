import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    projectName: { type: String, required: [true, "Project name is required"], trim: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
    description: { type: String, default: "" },
    deadline: { type: Date },
    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed"],
      default: "Pending",
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    // "auto": progress is recalculated from task completion whenever a task changes.
    // "manual": an admin explicitly set progress themselves - task changes won't override it
    // until they switch it back to auto.
    progressMode: { type: String, enum: ["auto", "manual"], default: "auto" },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
    budget: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

projectSchema.index({ organization: 1 });

export default mongoose.model("Project", projectSchema);
