import mongoose from "mongoose";

const aiInsightSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["business-advice", "health-score", "client-risk"],
      required: true,
    },
    relatedClient: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    input: { type: mongoose.Schema.Types.Mixed },
    output: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

aiInsightSchema.index({ organization: 1 });

export default mongoose.model("AiInsight", aiInsightSchema);
