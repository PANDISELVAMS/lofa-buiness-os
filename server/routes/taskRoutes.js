import express from "express";
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addTaskComment,
  uploadTaskAttachment,
  deleteTaskAttachment,
} from "../controllers/taskController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();
router.use(protect, authorize("admin", "manager"));

router.route("/").get(getTasks).post(createTask);
router.route("/:id").get(getTask).put(updateTask).delete(deleteTask);
router.post("/:id/comments", addTaskComment);
router.post("/:id/attachments", upload.single("file"), uploadTaskAttachment);
router.delete("/:id/attachments/:attachmentId", deleteTaskAttachment);

export default router;