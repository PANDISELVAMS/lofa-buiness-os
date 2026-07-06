import express from "express";
import {
  markAttendance,
  getAttendanceForMonth,
  getAttendanceSummary,
  getDashboardAttendanceSummary,
  deleteAttendance,
} from "../controllers/attendanceController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.get("/dashboard-summary", getDashboardAttendanceSummary);
router.post("/", markAttendance);
router.get("/:employeeId", getAttendanceForMonth);
router.get("/:employeeId/summary", getAttendanceSummary);
router.delete("/:id", deleteAttendance);

export default router;
