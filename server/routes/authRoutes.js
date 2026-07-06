import express from "express";
import { body } from "express-validator";
import {
  registerUser,
  registerViaInvite,
  inviteTeamMember,
  getPendingInvites,
  getTeamMembers,
  updateTeamMemberRole,
  deactivateTeamMember,
  reactivateTeamMember,
  loginUser,
  getMe,
  logoutUser,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../utils/validation.js";

const router = express.Router();

const registerRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
];

const loginRules = [
  body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

const inviteRegisterRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
];

router.post("/register", validate(registerRules), registerUser);
router.post("/register-invite/:token", validate(inviteRegisterRules), registerViaInvite);
router.post("/login", validate(loginRules), loginUser);
router.get("/me", protect, getMe);
router.post("/logout", protect, logoutUser);
router.post("/forgot-password", body("email").isEmail(), forgotPassword);
router.put("/reset-password/:token", resetPassword);

// Team management - admin/manager only
router.post("/invite", protect, authorize("admin", "manager"), inviteTeamMember);
router.get("/invites", protect, authorize("admin", "manager"), getPendingInvites);
router.get("/team", protect, authorize("admin", "manager"), getTeamMembers);
router.put("/team/:userId/role", protect, authorize("admin", "manager"), updateTeamMemberRole);
router.put("/team/:userId/deactivate", protect, authorize("admin", "manager"), deactivateTeamMember);
router.put("/team/:userId/reactivate", protect, authorize("admin", "manager"), reactivateTeamMember);

export default router;
