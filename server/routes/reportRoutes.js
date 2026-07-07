import express from "express";
import {
  getClientReport,
  getProjectReport,
  getRevenueReport,
  getAnalyticsReport,
  getPendingPaymentReport,
  getAttendanceReport,
} from "../controllers/reportController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.get("/clients", getClientReport);
router.get("/projects", getProjectReport);
router.get("/revenue", getRevenueReport);
router.get("/analytics", getAnalyticsReport);
router.get("/pending-payments", getPendingPaymentReport);
router.get("/attendance", getAttendanceReport);

export default router;