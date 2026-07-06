import express from "express";
import {
  getBusinessAdvice,
  getBusinessHealthScore,
  getClientRiskAnalysis,
  getAiHistory,
} from "../controllers/aiController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.post("/advice", getBusinessAdvice);
router.get("/health-score", getBusinessHealthScore);
router.get("/client-risk/:clientId", getClientRiskAnalysis);
router.get("/history", getAiHistory);

export default router;
