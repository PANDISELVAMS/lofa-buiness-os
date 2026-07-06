import express from "express";
import {
  getInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  downloadInvoicePDF,
  recordPayment,
} from "../controllers/invoiceController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.route("/").get(getInvoices).post(authorize("admin", "manager"), createInvoice);
router
  .route("/:id")
  .get(getInvoice)
  .put(authorize("admin", "manager"), updateInvoice)
  .delete(authorize("admin", "manager"), deleteInvoice);
router.get("/:id/pdf", downloadInvoicePDF);
router.post("/:id/payments", authorize("admin", "manager"), recordPayment);

export default router;
