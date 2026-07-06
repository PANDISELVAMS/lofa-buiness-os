import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    quantity: { type: Number, min: 1, default: 1 },
    rate: { type: Number, min: 0, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    invoiceNumber: { type: String, required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    items: [invoiceItemSchema],
    gstPercent: { type: Number, min: 0, default: 0 },
    amount: { type: Number, min: 0, required: true }, // total amount incl. GST
    amountPaid: { type: Number, min: 0, default: 0 }, // running total of recorded payments
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Paid", "Partial", "Pending", "Overdue"],
      default: "Pending",
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// Invoice numbers only need to be unique WITHIN an organization, not globally -
// otherwise two different businesses' first invoice ("INV-2026-0001") would collide.
invoiceSchema.index({ organization: 1, invoiceNumber: 1 }, { unique: true });

export default mongoose.model("Invoice", invoiceSchema);
