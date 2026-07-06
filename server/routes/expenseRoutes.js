import express from "express";
import { getExpenses, createExpense, updateExpense, deleteExpense } from "../controllers/expenseController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.route("/").get(getExpenses).post(authorize("admin", "manager"), createExpense);
router.route("/:id").put(authorize("admin", "manager"), updateExpense).delete(authorize("admin", "manager"), deleteExpense);

export default router;
