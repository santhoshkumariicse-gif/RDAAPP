import { env } from "../config/env.js";

export function httpsEnforce(req, res, next) {
  if (env.NODE_ENV !== "production" || !env.FORCE_HTTPS) return next();
  const proto = req.headers["x-forwarded-proto"];
  if (proto && proto !== "https") {
    return res.status(403).json({ success: false, message: "HTTPS required" });
  }
  next();
}
