import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  name: { type: String, required: true }, // e.g. "invoice-2026"
  value: { type: Number, default: 0 },
});

counterSchema.index({ organization: 1, name: 1 }, { unique: true });

const Counter = mongoose.model("Counter", counterSchema);

// Atomically increments and returns the next value - safe under concurrent requests,
// and never reuses a number even if the record that used it is later deleted.
export const getNextSequence = async (organizationId, name) => {
  const counter = await Counter.findOneAndUpdate(
    { organization: organizationId, name },
    { $inc: { value: 1 } },
    { new: true, upsert: true }
  );
  return counter.value;
};

export default Counter;
