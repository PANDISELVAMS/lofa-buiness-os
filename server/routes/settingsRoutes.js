import express from "express";
import {
  updateProfile,
  updateBusinessDetails,
  getBusinessDetails,
  changePassword,
  logoutAllSessions,
} from "../controllers/settingsController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect);

router.put("/profile", updateProfile);
router.put("/password", changePassword);
router.post("/logout-all", logoutAllSessions);

// Business details affect every teammate's invoices/reports - restrict writes to admin/manager
router.get("/business", getBusinessDetails);
router.put("/business", authorize("admin", "manager"), updateBusinessDetails);

export default router;
