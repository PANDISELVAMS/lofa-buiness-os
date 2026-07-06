import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "General" },
    amount: { type: Number, min: 0.01, required: true },
    date: { type: Date, default: Date.now },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

expenseSchema.index({ organization: 1 });

export default mongoose.model("Expense", expenseSchema);
