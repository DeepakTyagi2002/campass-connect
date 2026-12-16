import assert from "node:assert/strict";
import test from "node:test";
import { generateOtp, validateKietEmail } from "../middleware/auth.js";
import User from "../models/User.js";
import { EMAIL_OUTBOX_LOG, sendOtpEmail } from "../utils/email.js";

test("strictly enforces @kiet.edu email domain", () => {
  assert.equal(validateKietEmail("student@gmail.com"), null);
  assert.equal(validateKietEmail("fake@kiet.edu.in"), null);
  assert.equal(validateKietEmail("  Deepak@KIET.EDU "), "deepak@kiet.edu");
});

test("User Mongoose schema rejects non-@kiet.edu email", async () => {
  const badUser = new User({
    name: "Test User",
    email: "outsider@yahoo.com",
    passwordHash: "hashed",
  });
  await assert.rejects(() => badUser.validate(), /@kiet\.edu/);
});

test("generateOtp produces 6-digit string and email utility logs console fallback", async () => {
  EMAIL_OUTBOX_LOG.length = 0;
  const otp = generateOtp();
  assert.match(otp, /^\d{6}$/);

  const record = await sendOtpEmail("hemank@kiet.edu", "Hemank", otp);
  assert.equal(record.mode, "console");
  assert.equal(EMAIL_OUTBOX_LOG.length, 1);
  assert.ok(EMAIL_OUTBOX_LOG[0].body.includes(otp));
});
