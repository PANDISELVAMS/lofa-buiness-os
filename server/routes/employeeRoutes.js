import express from "express";
import {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from "../controllers/employeeController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
// Employee records (incl. salary, and now login credentials) are fully admin/manager-only.
// Employees themselves use /api/portal for their own tasks and attendance instead.
router.use(protect, authorize("admin", "manager"));

router.route("/").get(getEmployees).post(createEmployee);
router.route("/:id").get(getEmployee).put(updateEmployee).delete(deleteEmployee);

export default router;
