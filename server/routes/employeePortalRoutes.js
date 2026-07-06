import express from "express";
import {
  requireEmployeeRecord,
  getMyTasks,
  updateMyTaskStatus,
  addMyTaskComment,
  markMyAttendance,
  getMyAttendance,
  downloadMySalaryReport,
  downloadMyTaskReport,
} from "../controllers/employeePortalController.js";
import { getMyWorkAdvice } from "../controllers/employeeAiController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, requireEmployeeRecord);

router.get("/my-tasks", getMyTasks);
router.put("/my-tasks/:id/status", updateMyTaskStatus);
router.post("/my-tasks/:id/comments", addMyTaskComment);
router.get("/my-attendance", getMyAttendance);
router.post("/my-attendance", markMyAttendance);
router.get("/my-salary-report", downloadMySalaryReport);
router.get("/my-task-report", downloadMyTaskReport);
router.post("/my-ai/advice", getMyWorkAdvice);

export default router;