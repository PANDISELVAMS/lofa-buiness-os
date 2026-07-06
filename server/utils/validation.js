// Escapes regex special characters so user search input can never be
// interpreted as a regex pattern (prevents ReDoS / unexpected matches).
export const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Wraps express-validator's validationResult into a single reusable middleware.
// Usage: router.post("/", validate(rules), controller)
import { validationResult } from "express-validator";

export const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((v) => v.run(req)));
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  };
};
