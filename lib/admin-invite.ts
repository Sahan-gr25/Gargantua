import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

export const INVITE_TTL_DAYS = 2;
export const INVITE_TTL_MS = INVITE_TTL_DAYS * 24 * 60 * 60 * 1000;

export const createAdminInviteSchema = z.object({
  name: z
    .string()
    .trim()
    .max(120, "Name must be 120 characters or fewer.")
    .optional()
    .default(""),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address.")
    .transform((val) => val.toLowerCase()),
});

export const acceptAdminInviteSchema = z
  .object({
    token: z.string().trim().min(16, "Invalid invitation link."),
    name: z
      .string()
      .trim()
      .min(2, "Please enter your full name.")
      .max(120, "Name must be 120 characters or fewer."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function hashInviteToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateInviteToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashInviteToken(rawToken),
  };
}

export function resolveAppOrigin(request: Request): string {
  const configured =
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.CONTACT_ORIGIN?.trim();

  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }

  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`.replace(/\/+$/, "");
  }

  return new URL(request.url).origin;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildAdminInviteEmail(params: {
  recipientName: string;
  inviterName: string;
  inviteUrl: string;
  expiresAt: Date;
}): { subject: string; html: string; text: string } {
  const greeting = params.recipientName
    ? `Hi ${params.recipientName},`
    : "Welcome,";
  const expiryText = params.expiresAt.toUTCString();
  const safeGreeting = escapeHtml(greeting);
  const safeInviter = escapeHtml(params.inviterName);
  const safeUrl = escapeHtml(params.inviteUrl);
  const safeExpiry = escapeHtml(expiryText);

  const subject = "Welcome to Gargantua Admin — Set Up Your Password";

  const text = [
    greeting,
    "",
    `${params.inviterName} has invited you to join the Gargantua Software Solutions Admin Portal.`,
    "",
    "Use the one-time link below to create your password and activate your administrator account:",
    params.inviteUrl,
    "",
    `Important: This invitation link is valid for ${INVITE_TTL_DAYS} days (expires ${expiryText}) and can only be used once.`,
    "",
    "If you were not expecting this invitation, you can safely ignore this email.",
    "",
    "— Gargantua Software Solutions",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#050608;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#d5d7da;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#050608;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#101114;border:1px solid #2a2d33;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 20px;border-bottom:1px solid #22252b;">
                <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#a0a4aa;margin-bottom:8px;">
                  Gargantua Software Solutions
                </div>
                <h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:600;color:#e4e5e7;">
                  Admin Portal Invitation
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 32px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#e4e5e7;">
                  ${safeGreeting}
                </p>
                <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#b8bcc2;">
                  <strong style="color:#e4e5e7;">${safeInviter}</strong> has invited you to join the Gargantua Software Solutions Admin Portal as an administrator. Click the button below to create your password and activate your account.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                  <tr>
                    <td style="border-radius:10px;background-color:#e4e5e7;">
                      <a href="${safeUrl}" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:600;color:#090a0c;text-decoration:none;">
                        Create Password &amp; Activate Account
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#9ea2a8;">
                  This is a <strong style="color:#d5d7da;">one-time link</strong> valid for <strong style="color:#d5d7da;">${INVITE_TTL_DAYS} days</strong> (until ${safeExpiry}). Once you set your password, this link will automatically expire.
                </p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#7f848c;word-break:break-all;">
                  If the button does not work, copy and paste this link into your browser:<br />
                  <a href="${safeUrl}" style="color:#c0c0c0;text-decoration:underline;">${safeUrl}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

export async function sendAdminInviteEmail(params: {
  to: string;
  recipientName: string;
  inviterName: string;
  inviteUrl: string;
  expiresAt: Date;
}): Promise<{ emailSent: boolean }> {
  const apiKey =
    process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !fromEmail) {
    return { emailSent: false };
  }

  const mail = buildAdminInviteEmail({
    recipientName: params.recipientName,
    inviterName: params.inviterName,
    inviteUrl: params.inviteUrl,
    expiresAt: params.expiresAt,
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Gargantua Software Solutions <${fromEmail}>`,
        to: [params.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
    });

    if (!res.ok) {
      console.error("admin.invite.email.failed", res.status);
      return { emailSent: false };
    }

    return { emailSent: true };
  } catch (error) {
    console.error("admin.invite.email.error", error);
    return { emailSent: false };
  }
}
