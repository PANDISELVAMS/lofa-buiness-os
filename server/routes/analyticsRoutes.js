import express from "express";
import {
  getRevenueExpenseTrend,
  getClientGrowth,
  getProjectAnalytics,
  getClientAnalytics,
} from "../controllers/analyticsController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.get("/revenue-expense", getRevenueExpenseTrend);
router.get("/client-growth", getClientGrowth);
router.get("/projects", getProjectAnalytics);
router.get("/clients", getClientAnalytics);

export default router;
