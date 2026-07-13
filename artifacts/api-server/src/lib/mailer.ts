import nodemailer from "nodemailer";

const SUPPORT_EMAIL = "contactusplanoraa@gmail.com";

function createTransport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

async function send(opts: {
  to: string;
  subject: string;
  html: string;
}) {
  const transport = createTransport();
  if (!transport) return; // silently skip if not configured
  try {
    await transport.sendMail({
      from: `"Panoraa" <${process.env.GMAIL_USER}>`,
      to: opts.to,
      bcc: SUPPORT_EMAIL,
      subject: opts.subject,
      html: opts.html,
    });
  } catch {
    // non-critical — don't crash the request
  }
}

export async function sendTrialStartedEmail(to: string, name: string) {
  await send({
    to,
    subject: "Your 1-hour free trial has started — Panoraa",
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#080b14;color:#e2e8f0;padding:40px 32px;border-radius:12px;">
        <img src="https://panoraa.replit.app/panoraa-logo.png" alt="Panoraa" style="height:60px;margin-bottom:24px;" />
        <h2 style="color:#fff;font-size:22px;margin:0 0 12px;">Your free trial has started ✈️</h2>
        <p style="color:#94a3b8;margin:0 0 16px;">Hi ${name},</p>
        <p style="color:#94a3b8;margin:0 0 24px;">
          Your <strong style="color:#fff;">1-hour free trial</strong> of Panoraa Projection Mode is now active.
          Every aircraft and satellite above you is being tracked live — and you can project it onto your ceiling.
        </p>
        <a href="https://panoraa.replit.app/dashboard" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;">Open Dashboard</a>
        <p style="color:#64748b;font-size:12px;margin-top:32px;">
          Questions? Reply to this email or WhatsApp us at +91 83102 60793.<br/>
          — The Panoraa Team
        </p>
      </div>
    `,
  });
}

export async function sendSubscriptionConfirmEmail(to: string, name: string, plan: "monthly" | "yearly") {
  const planLabel = plan === "monthly" ? "Monthly (₹249/month)" : "Yearly (₹2,000/year)";
  const renewLabel = plan === "monthly" ? "in 30 days" : "in 1 year";
  await send({
    to,
    subject: `Subscription confirmed — ${planLabel} — Panoraa`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#080b14;color:#e2e8f0;padding:40px 32px;border-radius:12px;">
        <img src="https://panoraa.replit.app/panoraa-logo.png" alt="Panoraa" style="height:60px;margin-bottom:24px;" />
        <h2 style="color:#fff;font-size:22px;margin:0 0 12px;">You're subscribed! 🚀</h2>
        <p style="color:#94a3b8;margin:0 0 16px;">Hi ${name},</p>
        <p style="color:#94a3b8;margin:0 0 8px;">
          Your <strong style="color:#fff;">${planLabel}</strong> subscription is now active. Full Projection Mode, unlimited tracking, no restrictions.
        </p>
        <p style="color:#64748b;margin:0 0 24px;font-size:13px;">Your subscription will auto-renew ${renewLabel}. You can manage it anytime from your account page.</p>
        <a href="https://panoraa.replit.app/dashboard" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;">Open Dashboard</a>
        <p style="color:#64748b;font-size:12px;margin-top:32px;">
          Questions? Reply to this email or WhatsApp us at +91 83102 60793.<br/>
          — The Panoraa Team
        </p>
      </div>
    `,
  });
}
