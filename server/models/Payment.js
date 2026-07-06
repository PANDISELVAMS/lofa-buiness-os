import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: "Invoice", required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
    amount: { type: Number, min: 0.01, required: true },
    method: {
      type: String,
      enum: ["Cash", "Bank Transfer", "UPI", "Card", "Other"],
      default: "Bank Transfer",
    },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

paymentSchema.index({ organization: 1 });

export default mongoose.model("Payment", paymentSchema);
