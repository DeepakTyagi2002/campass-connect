import bcrypt from "bcryptjs";
import express from "express";
import {
  authenticateRequired,
  generateOtp,
  signToken,
  validateKietEmail,
} from "../middleware/auth.js";
import User from "../models/User.js";
import { sendOtpEmail } from "../utils/email.js";

const router = express.Router();

export function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department || "CSE",
    is_verified: Boolean(user.isVerified),
    created_at: user.createdAt,
  };
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role = "student", department = "CSE" } = req.body || {};
    const validEmail = validateKietEmail(email);
    if (!validEmail) {
      return res.status(400).json({ detail: "Only @kiet.edu email addresses are allowed" });
    }
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ detail: "Name must be at least 2 characters" });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ detail: "Password must be at least 6 characters" });
    }
    const safeRole = role === "admin" ? "admin" : "student";

    const existing = await User.findOne({ email: validEmail });
    if (existing && existing.isVerified) {
      return res.status(409).json({ detail: "An account with this @kiet.edu email already exists" });
    }

    const otp = generateOtp();
    const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const passwordHash = await bcrypt.hash(String(password), 10);

    if (existing) {
      existing.name = String(name).trim();
      existing.passwordHash = passwordHash;
      existing.role = safeRole;
      existing.department = String(department || "CSE").trim();
      existing.isVerified = false;
      existing.otpCode = otp;
      existing.otpExpiresAt = otpExpiresAt;
      await existing.save();
    } else {
      await User.create({
        name: String(name).trim(),
        email: validEmail,
        passwordHash,
        role: safeRole,
        department: String(department || "CSE").trim(),
        isVerified: false,
        otpCode: otp,
        otpExpiresAt,
      });
    }

    await sendOtpEmail(validEmail, String(name).trim(), otp);

    return res.status(201).json({
      message: "6-digit verification OTP sent to your @kiet.edu email.",
      email: validEmail,
    });
  } catch (err) {
    return res.status(500).json({ detail: err.message || "Registration failed" });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body || {};
    const validEmail = validateKietEmail(email);
    if (!validEmail) {
      return res.status(400).json({ detail: "Only @kiet.edu email addresses are allowed" });
    }

    const user = await User.findOne({ email: validEmail });
    if (!user) {
      return res.status(404).json({ detail: "Account not found" });
    }

    if (user.isVerified) {
      const token = signToken(user);
      return res.json({ access_token: token, token_type: "bearer", user: serializeUser(user) });
    }

    if (!user.otpCode || user.otpCode !== String(otp || "").trim()) {
      return res.status(400).json({ detail: "Invalid OTP code" });
    }
    if (user.otpExpiresAt && new Date() > user.otpExpiresAt) {
      return res.status(400).json({ detail: "OTP has expired" });
    }

    user.isVerified = true;
    user.otpCode = null;
    user.otpExpiresAt = null;
    await user.save();

    const token = signToken(user);
    return res.json({
      access_token: token,
      token_type: "bearer",
      user: serializeUser(user),
    });
  } catch (err) {
    return res.status(500).json({ detail: err.message || "OTP verification failed" });
  }
});

router.post("/resend-otp", async (req, res) => {
  try {
    const { email } = req.body || {};
    const validEmail = validateKietEmail(email);
    if (!validEmail) {
      return res.status(400).json({ detail: "Only @kiet.edu email addresses are allowed" });
    }

    const user = await User.findOne({ email: validEmail });
    if (!user) {
      return res.status(404).json({ detail: "Account not found" });
    }
    if (user.isVerified) {
      return res.status(400).json({ detail: "Account is already verified" });
    }

    const otp = generateOtp();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await sendOtpEmail(validEmail, user.name, otp);
    return res.json({ message: "A new 6-digit OTP has been sent to your @kiet.edu email." });
  } catch (err) {
    return res.status(500).json({ detail: err.message || "Failed to resend OTP" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password, login_type = "student" } = req.body || {};
    let normalizedInput = String(email || "").trim().toLowerCase();

    if (login_type === "admin" && normalizedInput === "admin") {
      normalizedInput = "admin@kiet.edu";
    }

    const validEmail = validateKietEmail(normalizedInput);
    if (!validEmail) {
      return res.status(400).json({ detail: "Only @kiet.edu email addresses are allowed" });
    }

    const user = await User.findOne({ email: validEmail });
    if (!user || !(await bcrypt.compare(String(password || ""), user.passwordHash))) {
      return res.status(401).json({ detail: "Invalid credentials" });
    }

    if (login_type === "admin" && user.role !== "admin") {
      return res.status(403).json({ detail: "Admin privileges required for admin login" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ detail: "Email not verified. Please verify your 6-digit OTP." });
    }

    const token = signToken(user);
    return res.json({
      access_token: token,
      token_type: "bearer",
      user: serializeUser(user),
    });
  } catch (err) {
    return res.status(500).json({ detail: err.message || "Login failed" });
  }
});

router.get("/me", authenticateRequired, (req, res) => {
  return res.json(serializeUser(req.user));
});

export default router;
