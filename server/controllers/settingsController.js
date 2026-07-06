import User from "../models/User.js";
import Organization from "../models/Organization.js";
import asyncHandler from "../utils/asyncHandler.js";

// @desc    Update personal profile info (name, avatar)
// @route   PUT /api/settings/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, avatar } = req.body;
  const user = await User.findById(req.user._id);

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar;

  await user.save();
  res.status(200).json({ success: true, user: user.toSafeObject() });
});

// @desc    Update organization/business details - shared across the whole team.
//          Only admins and managers can change these (enforced via authorize middleware on the route).
// @route   PUT /api/settings/business
export const updateBusinessDetails = asyncHandler(async (req, res) => {
  const { businessName, mobile, address, gstNumber } = req.body;
  const organization = await Organization.findById(req.user.organization);

  if (!organization) {
    return res.status(404).json({ success: false, message: "Organization not found" });
  }

  if (businessName !== undefined) organization.businessName = businessName;
  if (mobile !== undefined) organization.mobile = mobile;
  if (address !== undefined) organization.address = address;
  if (gstNumber !== undefined) organization.gstNumber = gstNumber;

  await organization.save();
  res.status(200).json({ success: true, organization });
});

// @desc    Get organization/business details
// @route   GET /api/settings/business
export const getBusinessDetails = asyncHandler(async (req, res) => {
  const organization = await Organization.findById(req.user.organization);
  res.status(200).json({ success: true, organization });
});

// @desc    Change password
// @route   PUT /api/settings/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Current password and a new password (min 6 chars) are required",
    });
  }

  const user = await User.findById(req.user._id).select("+password");
  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: "Current password is incorrect" });
  }

  user.password = newPassword;
  user.tokenVersion += 1; // invalidates any other active sessions/cookies
  await user.save();

  res.status(200).json({ success: true, message: "Password updated successfully" });
});

// @desc    Log out of all devices/sessions (bumps tokenVersion, invalidating every
//          existing cookie/token immediately, including the one making this request -
//          the client should redirect to login afterward)
// @route   POST /api/settings/logout-all
export const logoutAllSessions = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.tokenVersion += 1;
  await user.save();
  res.status(200).json({ success: true, message: "Logged out of all devices" });
});
