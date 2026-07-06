import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: [true, "Employee name is required"], trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    department: { type: String, trim: true, default: "" },
    role: { type: String, trim: true, default: "" },
    salary: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    // If set, this employee can log in themselves (self-service portal:
    // view/update their own assigned tasks, mark their own attendance).
    userAccount: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

employeeSchema.index({ organization: 1 });

export default mongoose.model("Employee", employeeSchema);
