import crypto from "crypto";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import TeamInvite from "../models/TeamInvite.js";
import { generateToken, sendTokenResponse, clearTokenCookie } from "../utils/generateToken.js";
import sendEmail from "../utils/sendEmail.js";
import asyncHandler from "../utils/asyncHandler.js";

// @desc    Register new user - creates a brand new Organization (the user becomes its admin)
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, businessName } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ success: false, message: "User already exists with this email" });
  }

  const organization = await Organization.create({
    name: businessName || `${name}'s Business`,
    businessName: businessName || "",
    createdBy: null, // set after user is created (chicken/egg), patched below
  });

  const user = await User.create({
    name,
    email,
    password,
    organization: organization._id,
    role: "admin", // creator of the organization is always its admin
  });

  organization.createdBy = user._id;
  await organization.save();

  const token = generateToken(user._id, user.tokenVersion);
  sendTokenResponse(res, 201, token, { user: user.toSafeObject() });
});

// @desc    Register via a team invite - joins the inviter's existing organization
// @route   POST /api/auth/register-invite/:token
// @access  Public
export const registerViaInvite = asyncHandler(async (req, res) => {
  const { name, password } = req.body;
  const invite = await TeamInvite.findOne({ token: req.params.token, acceptedAt: null });

  if (!invite || invite.expiresAt < new Date()) {
    return res.status(400).json({ success: false, message: "Invite link is invalid or has expired" });
  }

  const existingUser = await User.findOne({ email: invite.email });
  if (existingUser) {
    return res.status(400).json({ success: false, message: "An account with this email already exists" });
  }

  const user = await User.create({
    name,
    email: invite.email,
    password,
    organization: invite.organization,
    role: invite.role,
  });

  invite.acceptedAt = new Date();
  await invite.save();

  const token = generateToken(user._id, user.tokenVersion);
  sendTokenResponse(res, 201, token, { user: user.toSafeObject() });
});

// @desc    Invite a teammate into your organization (admin/manager only).
//          A manager can only invite employees or other managers - never an admin,
//          which would otherwise let a lower-privilege role grant full admin rights.
// @route   POST /api/auth/invite
// @access  Private (admin, manager)
export const inviteTeamMember = asyncHandler(async (req, res) => {
  const { email, role } = req.body;

  if (!email) return res.status(400).json({ success: false, message: "Email is required" });

  const safeRole = ["admin", "manager", "employee"].includes(role) ? role : "employee";

  if (req.user.role === "manager" && safeRole === "admin") {
    return res.status(403).json({ success: false, message: "Managers cannot grant admin access. Ask an admin to send this invite." });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ success: false, message: "This person already has an account" });
  }

  // Superseding an older pending invite for the same email avoids two live,
  // possibly different-role invite links both being valid at once.
  await TeamInvite.deleteMany({ organization: req.user.organization, email, acceptedAt: null });

  const token = crypto.randomBytes(24).toString("hex");
  const invite = await TeamInvite.create({
    organization: req.user.organization,
    email,
    role: safeRole,
    token,
    invitedBy: req.user._id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
  });

  const inviteUrl = `${process.env.CLIENT_URL}/join/${token}`;

  try {
    await sendEmail({
      to: email,
      subject: `You've been invited to join ${req.user.name}'s team on LOFA Business OS`,
      html: `<p>${req.user.name} invited you to join their business workspace as a <b>${invite.role}</b>.</p>
             <p><a href="${inviteUrl}">${inviteUrl}</a></p>
             <p>This invite expires in 7 days.</p>`,
    });
  } catch (err) {
    // Invite still created even if email fails - admin can share the link manually
  }

  res.status(201).json({ success: true, invite: { email: invite.email, role: invite.role, inviteUrl } });
});

// @desc    List pending invites for the organization
// @route   GET /api/auth/invites
export const getPendingInvites = asyncHandler(async (req, res) => {
  const invites = await TeamInvite.find({ organization: req.user.organization, acceptedAt: null }).sort({
    createdAt: -1,
  });
  res.status(200).json({ success: true, invites });
});

// @desc    List all team members in your organization (name, email, role, active status)
// @route   GET /api/auth/team
// @access  Private (admin, manager)
export const getTeamMembers = asyncHandler(async (req, res) => {
  const members = await User.find({ organization: req.user.organization }).select(
    "name email role active createdAt"
  );
  res.status(200).json({ success: true, members });
});

// @desc    Change a team member's role. Managers cannot promote anyone to admin,
//          and nobody can demote the organization's last remaining admin
//          (which would permanently lock the business out of admin-only settings).
// @route   PUT /api/auth/team/:userId/role
// @access  Private (admin, manager)
export const updateTeamMemberRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!["admin", "manager", "employee"].includes(role)) {
    return res.status(400).json({ success: false, message: "Invalid role" });
  }
  if (req.user.role === "manager" && role === "admin") {
    return res.status(403).json({ success: false, message: "Managers cannot grant admin access" });
  }

  const member = await User.findOne({ _id: req.params.userId, organization: req.user.organization });
  if (!member) return res.status(404).json({ success: false, message: "Team member not found" });

  if (member.role === "admin" && role !== "admin") {
    const adminCount = await User.countDocuments({ organization: req.user.organization, role: "admin", active: true });
    if (adminCount <= 1) {
      return res.status(400).json({ success: false, message: "Cannot demote the only remaining admin" });
    }
  }

  member.role = role;
  await member.save();
  res.status(200).json({ success: true, message: "Role updated", member: { id: member._id, role: member.role } });
});

// @desc    Deactivate a team member - they can no longer log in, and any existing
//          session is invalidated immediately (tokenVersion bump). Cannot deactivate
//          yourself, and cannot remove the last remaining admin.
// @route   PUT /api/auth/team/:userId/deactivate
// @access  Private (admin, manager)
export const deactivateTeamMember = asyncHandler(async (req, res) => {
  const member = await User.findOne({ _id: req.params.userId, organization: req.user.organization });
  if (!member) return res.status(404).json({ success: false, message: "Team member not found" });

  if (String(member._id) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: "You cannot deactivate your own account" });
  }
  if (member.role === "admin") {
    const adminCount = await User.countDocuments({ organization: req.user.organization, role: "admin", active: true });
    if (adminCount <= 1) {
      return res.status(400).json({ success: false, message: "Cannot deactivate the only remaining admin" });
    }
  }

  member.active = false;
  member.tokenVersion += 1; // kill any existing session immediately
  await member.save();

  res.status(200).json({ success: true, message: "Team member deactivated" });
});

// @desc    Reactivate a previously deactivated team member
// @route   PUT /api/auth/team/:userId/reactivate
export const reactivateTeamMember = asyncHandler(async (req, res) => {
  const member = await User.findOne({ _id: req.params.userId, organization: req.user.organization });
  if (!member) return res.status(404).json({ success: false, message: "Team member not found" });

  member.active = true;
  await member.save();
  res.status(200).json({ success: true, message: "Team member reactivated" });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }

  const token = generateToken(user._id, user.tokenVersion);
  sendTokenResponse(res, 200, token, { user: user.toSafeObject() });
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user.toSafeObject() });
});

// @desc    Logout - clears the auth cookie
// @route   POST /api/auth/logout
// @access  Private
export const logoutUser = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.status(200).json({ success: true, message: "Logged out successfully" });
});

// @desc    Forgot password - sends reset link via email
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(200).json({
      success: true,
      message: "If an account with that email exists, a reset link has been sent",
    });
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "LOFA Business OS - Password Reset",
      html: `<p>Hi ${user.name},</p>
             <p>You requested a password reset. Click the link below to set a new password. This link expires in 30 minutes.</p>
             <p><a href="${resetUrl}">${resetUrl}</a></p>
             <p>If you did not request this, please ignore this email.</p>`,
    });

    res.status(200).json({
      success: true,
      message: "If an account with that email exists, a reset link has been sent",
    });
  } catch (error) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    res.status(500).json({ success: false, message: "Email could not be sent" });
  }
});

// @desc    Reset password using token
// @route   PUT /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select("+resetPasswordToken +resetPasswordExpire");

  if (!user) {
    return res.status(400).json({ success: false, message: "Invalid or expired reset token" });
  }

  if (!req.body.password || req.body.password.length < 6) {
    return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.tokenVersion += 1; // invalidate any sessions from before the reset
  await user.save();

  const token = generateToken(user._id, user.tokenVersion);
  sendTokenResponse(res, 200, token, { message: "Password reset successful" });
});
