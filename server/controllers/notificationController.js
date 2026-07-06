import Notification from "../models/Notification.js";
import asyncHandler from "../utils/asyncHandler.js";

// Notifications are visible to the whole organization (broadcast, user=null)
// or targeted to the requesting user specifically.
export const getNotifications = asyncHandler(async (req, res) => {
  const query = {
    organization: req.user.organization,
    $or: [{ user: null }, { user: req.user._id }],
  };

  const notifications = await Notification.find(query).sort({ createdAt: -1 }).limit(50);
  const unreadCount = await Notification.countDocuments({ ...query, read: false });
  res.status(200).json({ success: true, notifications, unreadCount });
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!notification) return res.status(404).json({ success: false, message: "Notification not found" });
  notification.read = true;
  await notification.save();
  res.status(200).json({ success: true, notification });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { organization: req.user.organization, read: false },
    { read: true }
  );
  res.status(200).json({ success: true, message: "All notifications marked as read" });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!notification) return res.status(404).json({ success: false, message: "Notification not found" });
  await notification.deleteOne();
  res.status(200).json({ success: true, message: "Notification deleted" });
});

// Internal helper (used by cron jobs) - dedupeKey prevents the same reminder
// from being created twice (e.g. after a server restart re-runs the cron).
export const createNotification = async ({ organization, user = null, title, message, type = "info", link = "", dedupeKey = "" }) => {
  if (dedupeKey) {
    const existing = await Notification.findOne({ organization, dedupeKey });
    if (existing) return existing;
  }
  return Notification.create({ organization, user, title, message, type, link, dedupeKey });
};
