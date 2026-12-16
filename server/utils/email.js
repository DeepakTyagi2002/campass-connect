import nodemailer from "nodemailer";

export const EMAIL_OUTBOX_LOG = [];

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

export async function sendEmail({ to, subject, body }) {
  const from = process.env.SMTP_FROM || "noreply@kiet.edu";
  const record = { to, subject, body, mode: "console" };

  const transporter = getTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({ from, to, subject, text: body });
      record.mode = "smtp";
      EMAIL_OUTBOX_LOG.push(record);
      return record;
    } catch (err) {
      console.warn(`[CampusConnect Email Warning] SMTP failed (${err.message}); falling back to console.`);
    }
  }

  console.log("\n" + "=".repeat(64));
  console.log("[CampusConnect Email Preview - Console Fallback]");
  console.log(`To      : ${to}`);
  console.log(`From    : ${from}`);
  console.log(`Subject : ${subject}`);
  console.log("-".repeat(64));
  console.log(body);
  console.log("=".repeat(64) + "\n");

  EMAIL_OUTBOX_LOG.push(record);
  return record;
}

export async function sendOtpEmail(to, name, otp) {
  return sendEmail({
    to,
    subject: `[CampusConnect] Your verification code: ${otp}`,
    body:
      `Hi ${name},\n\n` +
      `Welcome to CampusConnect (KIET Group of Institutions)!\n` +
      `Your 6-digit email verification OTP is: ${otp}\n\n` +
      `This code expires in 15 minutes.\n\n` +
      `— CampusConnect Team`,
  });
}

export async function sendRegistrationEmail({
  to,
  name,
  eventTitle,
  venue,
  dateLabel,
  timeLabel,
  eventId,
}) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const eventUrl = `${clientUrl}/events/${eventId}`;
  return sendEmail({
    to,
    subject: `[CampusConnect] Registration Confirmed: ${eventTitle}`,
    body:
      `Hi ${name},\n\n` +
      `You are registered for '${eventTitle}'!\n` +
      `Date: ${dateLabel} (${timeLabel})\n` +
      `Venue: ${venue}\n\n` +
      `View event details & discussion thread:\n${eventUrl}\n\n` +
      `— CampusConnect`,
  });
}

export async function sendCommentOrganizerEmail({
  organizerEmail,
  eventTitle,
  commenterName,
  commenterEmail,
  commentText,
  eventId,
}) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const eventUrl = `${clientUrl}/events/${eventId}#discussion`;
  return sendEmail({
    to: organizerEmail,
    subject: `[CampusConnect] New comment on '${eventTitle}'`,
    body:
      `Hello Organizer,\n\n` +
      `${commenterName} (${commenterEmail}) posted a new comment on '${eventTitle}':\n\n` +
      `"${commentText}"\n\n` +
      `Reply in the event discussion thread:\n${eventUrl}\n\n` +
      `— CampusConnect`,
  });
}

export async function sendReplyNotificationEmail({
  parentAuthorEmail,
  parentAuthorName,
  replierName,
  replierEmail,
  eventTitle,
  replyText,
  eventId,
}) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const eventUrl = `${clientUrl}/events/${eventId}#discussion`;
  return sendEmail({
    to: parentAuthorEmail,
    subject: `[CampusConnect] ${replierName} replied to your comment on '${eventTitle}'`,
    body:
      `Hi ${parentAuthorName},\n\n` +
      `${replierName} (${replierEmail}) replied to your comment on '${eventTitle}':\n\n` +
      `"${replyText}"\n\n` +
      `View and continue the conversation:\n${eventUrl}\n\n` +
      `— CampusConnect`,
  });
}

export async function sendBulkEventEmail({
  recipients,
  eventTitle,
  subjectLine,
  messageBody,
  eventId,
}) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const eventUrl = `${clientUrl}/events/${eventId}`;
  const fullSubject = `[CampusConnect | ${eventTitle}] ${subjectLine}`;
  const fullBody =
    `${messageBody}\n\n` +
    `Event Page: ${eventUrl}\n\n` +
    `— CampusConnect Event Organizers`;

  let count = 0;
  for (const emailAddr of recipients) {
    await sendEmail({ to: emailAddr, subject: fullSubject, body: fullBody });
    count += 1;
  }
  return count;
}
