import jwt from "jsonwebtoken";

export const generateToken = (userId, tokenVersion = 0) => {
  return jwt.sign({ id: userId, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// Sets the JWT as an httpOnly cookie so it's inaccessible to JS (XSS-resistant).
// Also returned in the JSON body for non-browser API clients that need Bearer auth.
export const sendTokenResponse = (res, statusCode, token, payload) => {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
  };

  res.cookie("token", token, cookieOptions);
  res.status(statusCode).json({ success: true, token, ...payload });
};

export const clearTokenCookie = (res) => {
  res.clearCookie("token", { path: "/" });
};

export default generateToken;
