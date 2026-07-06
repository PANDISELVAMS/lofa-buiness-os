import express from "express";
import { getEvents, createEvent, updateEvent, deleteEvent } from "../controllers/eventController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.route("/").get(getEvents).post(createEvent);
router.route("/:id").put(updateEvent).delete(deleteEvent);

export default router;
