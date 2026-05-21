import nodemailer from "nodemailer";

// ---------------------------------------------------------------------------
// Transport – configured via environment variables
// SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS
// For Gmail: SMTP_HOST=smtp.gmail.com  SMTP_PORT=465  SMTP_SECURE=true
// ---------------------------------------------------------------------------
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 465,
  secure: process.env.SMTP_SECURE !== "false", // true by default (SSL)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ---------------------------------------------------------------------------
// HTML email template for plan invites
// ---------------------------------------------------------------------------
function buildInviteHtml(params: {
  inviterName: string;
  planName: string;
  inviteUrl: string;
  expiresInDays: number;
}): string {
  const { inviterName, planName, inviteUrl, expiresInDays } = params;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're invited to a travel plan!</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background-color: #f0f4f8; font-family: 'Segoe UI', Arial, sans-serif; }
    .wrapper { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 40px 32px; text-align: center; }
    .header img { width: 48px; height: 48px; margin-bottom: 16px; }
    .header h1 { color: #ffffff; font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { color: #bfdbfe; font-size: 14px; margin-top: 6px; }
    .body { padding: 40px 32px; }
    .greeting { font-size: 16px; color: #374151; margin-bottom: 20px; line-height: 1.6; }
    .plan-card { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 20px 24px; margin: 24px 0; }
    .plan-card .label { font-size: 11px; font-weight: 600; color: #6366f1; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
    .plan-card .plan-name { font-size: 20px; font-weight: 700; color: #1e3a5f; }
    .cta-wrapper { text-align: center; margin: 32px 0; }
    .cta-btn { display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); color: #ffffff !important; text-decoration: none; font-size: 16px; font-weight: 600; padding: 14px 36px; border-radius: 8px; letter-spacing: 0.3px; }
    .cta-btn:hover { opacity: 0.92; }
    .note { font-size: 13px; color: #6b7280; text-align: center; margin-top: 8px; }
    .divider { border: none; border-top: 1px solid #e5e7eb; margin: 28px 0; }
    .fallback { font-size: 12px; color: #9ca3af; word-break: break-all; text-align: center; margin-top: 12px; }
    .footer { background: #f9fafb; padding: 24px 32px; text-align: center; }
    .footer p { font-size: 12px; color: #9ca3af; line-height: 1.8; }
    .footer a { color: #6366f1; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Header -->
    <div class="header">
      <h1>✈️ Travel Planner AI</h1>
      <p>Smart travel planning, together.</p>
    </div>

    <!-- Body -->
    <div class="body">
      <p class="greeting">
        Hey there 👋,<br /><br />
        <strong>${inviterName}</strong> has invited you to collaborate on a travel plan.
        Join them to view the itinerary, track expenses, and plan the perfect trip together!
      </p>

      <!-- Plan card -->
      <div class="plan-card">
        <div class="label">📍 Travel Plan</div>
        <div class="plan-name">${planName}</div>
      </div>

      <!-- CTA -->
      <div class="cta-wrapper">
        <a href="${inviteUrl}" class="cta-btn">Accept Invitation &rarr;</a>
        <p class="note">This invite expires in <strong>${expiresInDays} day${expiresInDays !== 1 ? "s" : ""}</strong>.</p>
      </div>

      <hr class="divider" />

      <p class="fallback">
        If the button doesn't work, copy and paste this link into your browser:<br />
        <a href="${inviteUrl}" style="color:#6366f1;">${inviteUrl}</a>
      </p>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>
        You received this email because someone invited you to Travel Planner AI.<br />
        If you didn't expect this, you can safely ignore it.<br />
        &copy; ${new Date().getFullYear()} Travel Planner AI. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface SendInviteEmailOptions {
  to: string;
  inviterName: string;
  planName: string;
  inviteUrl: string;
  expiresInDays?: number;
}

export async function sendInviteEmail(opts: SendInviteEmailOptions): Promise<void> {
  const { to, inviterName, planName, inviteUrl, expiresInDays = 7 } = opts;

  const html = buildInviteHtml({ inviterName, planName, inviteUrl, expiresInDays });

  await transporter.sendMail({
    from: `"Travel Planner AI" <${process.env.SMTP_USER}>`,
    to,
    subject: `${inviterName} invited you to collaborate on "${planName}"`,
    html,
    // Plain-text fallback
    text: `${inviterName} invited you to join the travel plan "${planName}" on Travel Planner AI.\n\nAccept your invitation here:\n${inviteUrl}\n\nThis invite expires in ${expiresInDays} day(s).`,
  });

  console.log(`[mailer] invite email sent to ${to}`);
}
