import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const JWT_SECRET = () => process.env.JWT_SECRET || "campusconnect-dev-secret-change-in-prod";

export function validateKietEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@kiet\.edu$/i.test(normalized)) {
    return null;
  }
  return normalized;
}

export function generateOtp() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

export function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role },
    JWT_SECRET(),
    { expiresIn: "7d" }
  );
}

export async function authenticateOptional(req, _res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }
  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET());
    const user = await User.findById(payload.sub);
    req.user = user && user.isVerified ? user : null;
  } catch {
    req.user = null;
  }
  next();
}

export async function authenticateRequired(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ detail: "Authentication required" });
  }
  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET());
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ detail: "User not found" });
    }
    if (!user.isVerified) {
      return res.status(403).json({ detail: "Account email is not verified" });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ detail: "Invalid or expired token" });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ detail: "Admin access required" });
  }
  next();
}
