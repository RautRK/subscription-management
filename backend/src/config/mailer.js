// src/config/mailer.js
import dotenv from "dotenv";
dotenv.config();

import nodemailer from "nodemailer";

function createTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;

  // If any critical var is missing, use dev fallback (console log only)
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    return {
      sendMail: async (opts) => {
        console.log("=== DEV EMAIL (missing SMTP config) ===");
        console.log("To:", opts.to);
        console.log("Subject:", opts.subject);
        console.log("Text:", opts.text);
        console.log("HTML:", opts.html);
        console.log("=======================================");
        return { messageId: "dev-email" };
      },
      verify: async () => console.warn("[SMTP] Skipped verify: missing env vars"),
    };
  }

  const port = Number(SMTP_PORT);
  let secure = String(SMTP_SECURE) === "true";

  // Auto-correct common mismatches
  if (port === 465) secure = true;
  if (port === 587) secure = false;

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure, // true for 465, false for 587
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    logger: true, // log SMTP traffic
    debug: true,
  });

  return transporter;
}

const mailer = createTransport();

/**
 * Send verification email
 * @param {string} to Recipient email
 * @param {string} code 6-digit verification code
 */
export async function sendVerificationEmail(to, code) {
  const from = process.env.MAIL_FROM || process.env.SMTP_USER || "no-reply@example.com";
  const subject = "Verify your email";
  const text = `Your verification code is: ${code}`;
  const html = `<p>Your verification code is: <b>${code}</b></p>`;

  try {
    const info = await mailer.sendMail({ from, to, subject, text, html });
    console.log("[EMAIL SENT]", { messageId: info.messageId, response: info.response });
    return info;
  } catch (err) {
    console.error("[EMAIL SEND ERROR]", {
      name: err?.name,
      code: err?.code,
      command: err?.command,
      response: err?.response,
      message: err?.message,
    });
    throw err;
  }
}

// Optional: verify transporter at startup
export async function verifySMTP() {
  try {
    await mailer.verify();
    console.log("[SMTP] Ready to send emails.");
  } catch (err) {
    console.error("[SMTP VERIFY ERROR]", {
      code: err?.code,
      command: err?.command,
      response: err?.response,
      message: err?.message,
    });
  }
}
