import cron from "node-cron";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import { createNotification } from "../controllers/notificationController.js";

// Runs daily at 8 AM server time. Uses a per-entity-per-day dedupeKey so that
// re-running the job (e.g. after a free-tier host sleeps/wakes, or a manual
// restart) never creates duplicate notifications for the same event.
export const startReminderCron = () => {
  cron.schedule("0 8 * * *", async () => {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(23, 59, 59, 999);
      const now = new Date();
      const todayKey = now.toISOString().slice(0, 10); // YYYY-MM-DD

      const dueSoonProjects = await Project.find({
        status: { $ne: "Completed" },
        deadline: { $gte: now, $lte: tomorrow },
      });

      for (const project of dueSoonProjects) {
        await createNotification({
          organization: project.organization,
          title: "Project deadline approaching",
          message: `"${project.projectName}" is due tomorrow.`,
          type: "deadline",
          link: `/projects/${project._id}`,
          dedupeKey: `deadline:${project._id}:${todayKey}`,
        });
      }

      const overdueInvoices = await Invoice.find({
        status: { $in: ["Pending", "Partial"] },
        dueDate: { $lt: now },
      });

      for (const invoice of overdueInvoices) {
        invoice.status = "Overdue";
        await invoice.save();
        await createNotification({
          organization: invoice.organization,
          title: "Invoice overdue",
          message: `Invoice ${invoice.invoiceNumber} is now overdue.`,
          type: "payment",
          link: `/invoices/${invoice._id}`,
          dedupeKey: `overdue:${invoice._id}:${todayKey}`,
        });
      }

      console.log(
        `[reminder-cron] ${dueSoonProjects.length} deadline reminders, ${overdueInvoices.length} invoices marked overdue`
      );
    } catch (err) {
      console.error("[reminder-cron] error:", err.message);
    }
  });
};
