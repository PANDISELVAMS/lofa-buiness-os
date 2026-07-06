import express from "express";
import {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  addClientNote,
} from "../controllers/clientController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.route("/").get(getClients).post(createClient);
router.route("/:id").get(getClient).put(updateClient).delete(authorize("admin", "manager"), deleteClient);
router.post("/:id/notes", addClientNote);

export default router;
