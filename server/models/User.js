import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
      select: false,
    },
    avatar: { type: String, default: "" },
    // Business/enterprise contact details now live on Organization (shared across the team).
    // Kept here as a fallback only for solo users who haven't set up org details yet.
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    role: {
      type: String,
      enum: ["admin", "manager", "employee"],
      default: "admin",
    },
    // Deactivated members can no longer log in or use existing sessions,
    // without needing to delete their historical record (audit trail intact).
    active: { type: Boolean, default: true },
    // Bumped on password change/reset and on explicit "log out everywhere" -
    // any JWT issued before the bump is rejected even if not yet expired.
    tokenVersion: { type: Number, default: 0 },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  return obj;
};

export default mongoose.model("User", userSchema);
