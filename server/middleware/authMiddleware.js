import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  let token;

  // Prefer httpOnly cookie (safer against XSS); fall back to Bearer header
  // for API clients (mobile apps, Postman, etc.) that can't use cookies.
  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: "Not authorized, no token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    if (!req.user.active) {
      return res.status(403).json({ success: false, message: "This account has been deactivated" });
    }
    if ((decoded.tokenVersion ?? 0) !== req.user.tokenVersion) {
      return res.status(401).json({ success: false, message: "Session expired, please log in again" });
    }
    if (!req.user.organization) {
      return res.status(403).json({ success: false, message: "Account is not linked to an organization" });
    }

    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Not authorized, invalid token" });
  }
};

// Restricts a route to specific roles within the user's organization.
// Usage: router.delete("/:id", protect, authorize("admin", "manager"), controller)
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not permitted to perform this action`,
      });
    }
    next();
  };
};
