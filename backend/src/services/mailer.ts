import nodemailer from "nodemailer";

export async function sendTenantActivationEmail(
  recipient: string,
  fullName: string,
  activationUrl: string
): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.EMAIL_FROM;
  const fromName = process.env.EMAIL_FROM_NAME || "RentFlow";

  if (!host || !user || !pass || !from) {
    throw new Error("Email service configuration is incomplete.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: { name: fromName, address: from },
    to: recipient,
    subject: "Activate your RentFlow tenant account",
    text: `Hello ${fullName},

Your landlord has registered you on RentFlow. Activate your account and create your password using this link:

${activationUrl}

This link expires in 24 hours and can only be used once.

If you were not expecting this email, you can ignore it.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#24352b"><h2 style="color:#159b4c">Welcome to RentFlow</h2><p>Hello ${escapeHtml(fullName)},</p><p>Your landlord has registered you on RentFlow. Activate your tenant account and create your password using the button below.</p><p><a href="${activationUrl}" style="display:inline-block;background:#159b4c;color:white;padding:12px 20px;text-decoration:none;border-radius:6px">Activate account</a></p><p>This link expires in 24 hours and can only be used once.</p><p>If you were not expecting this email, you can ignore it.</p></div>`,
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] || character);
}
