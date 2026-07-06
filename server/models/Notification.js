import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    // If null, it's a broadcast to the whole organization; otherwise targeted to one user.
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ["info", "deadline", "payment", "system"],
      default: "info",
    },
    read: { type: Boolean, default: false },
    link: { type: String, default: "" },
    // Prevents the daily cron from spamming duplicate reminders for the same entity
    dedupeKey: { type: String, default: "" },
  },
  { timestamps: true }
);

notificationSchema.index({ organization: 1 });
notificationSchema.index({ dedupeKey: 1 });

export default mongoose.model("Notification", notificationSchema);
