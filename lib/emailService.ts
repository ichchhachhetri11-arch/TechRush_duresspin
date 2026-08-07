import { updateDuressEvent } from "./duressService";

export interface EmailAlertPayload {
  eventId: string;
  triggeredAt: string;
  transactionAmount: number;
  transactionRecipient: string;
  transactionId: string;
  ipAddress: string | null;
  userAgent: string | null;
  location: string | null;
  severity?: "STANDARD" | "HIGH";
}

/**
 * Dispatches an actionable security alert email to SECONDARY_ALERT_EMAIL
 * Non-blocking, non-fatal to the transaction flow, with 1 retry attempt.
 */
export async function sendDuressEmailAlert(payload: EmailAlertPayload): Promise<boolean> {
  const recipientEmail = process.env.SECONDARY_ALERT_EMAIL || "security-ops@trustbank-guard.internal";
  const resendApiKey = process.env.RESEND_API_KEY;
  const adminDashboardUrl = process.env.NEXT_PUBLIC_APP_URL
    ? `${process.env.NEXT_PUBLIC_APP_URL}/admin`
    : "http://localhost:3000/admin";

  const isHighRisk = payload.severity === "HIGH";
  const emailSubject = isHighRisk
    ? "🚨 [HIGH RISK ALERT] Unusual Account Activity Detected"
    : "Security Alert: Unusual Account Activity Detected";

  const emailHtmlBody = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
          .card { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
          .header { font-size: 18px; font-weight: 800; color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
          .badge { display: inline-block; background-color: ${isHighRisk ? '#fef2f2' : '#fffbeb'}; color: ${isHighRisk ? '#dc2626' : '#d97706'}; border: 1px solid ${isHighRisk ? '#fecaca' : '#fef3c7'}; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 16px; }
          .table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
          .table td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
          .table td.label { font-weight: 600; color: #64748b; width: 40%; }
          .table td.value { font-weight: 700; color: #0f172a; }
          .button { display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; font-size: 14px; margin-top: 24px; }
          .footer { font-size: 11px; color: #94a3b8; margin-top: 32px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="badge">${isHighRisk ? 'HIGH RISK ALERT · UNTRUSTED DEVICE' : 'High Priority Incident'}</div>
          <div class="header">TrustBank Cyber Security Alert</div>
          <p style="font-size: 14px; color: #334155; line-height: 1.6;">
            An unusual high-risk transaction flag was recorded on an active banking session. Immediate verification is requested.
          </p>

          <table class="table">
            <tr>
              <td class="label">Timestamp</td>
              <td class="value">${new Date(payload.triggeredAt).toUTCString()}</td>
            </tr>
            <tr>
              <td class="label">Risk Severity</td>
              <td class="value" style="color: ${isHighRisk ? '#dc2626' : '#2563eb'};">${isHighRisk ? 'HIGH RISK (NEW IP/DEVICE)' : 'STANDARD'}</td>
            </tr>
            <tr>
              <td class="label">Transaction Amount</td>
              <td class="value" style="color: #dc2626;">₹${payload.transactionAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr>
              <td class="label">Target Recipient</td>
              <td class="value">${payload.transactionRecipient}</td>
            </tr>
            <tr>
              <td class="label">Transaction Ref ID</td>
              <td class="value"><code>${payload.transactionId}</code></td>
            </tr>
            <tr>
              <td class="label">IP Address & Location</td>
              <td class="value">${payload.ipAddress || "127.0.0.1"} (${payload.location || "Simulated Geo"})</td>
            </tr>
            <tr>
              <td class="label">User Agent / Device</td>
              <td class="value" style="font-size: 12px; font-family: monospace;">${payload.userAgent || "Browser Client"}</td>
            </tr>
          </table>

          <a href="${adminDashboardUrl}" class="button" style="color: #ffffff;">Open Security Ops Center</a>

          <div class="footer">
            Automated Alert System · TrustBank Security Operations Center · Ref Event: ${payload.eventId}
          </div>
        </div>
      </body>
    </html>
  `;

  const attemptSend = async (): Promise<boolean> => {
    if (!resendApiKey) {
      console.log(`[EmailFailsafe] Dev Mode Notice: No RESEND_API_KEY set. Alert email [${emailSubject}] to [${recipientEmail}] simulated.`);
      return false;
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "TrustBank Security <onboarding@resend.dev>",
          to: [recipientEmail],
          subject: emailSubject,
          html: emailHtmlBody,
        }),
      });

      if (res.ok) {
        console.log(`[EmailFailsafe] Alert email successfully sent to ${recipientEmail}`);
        return true;
      } else {
        const errorText = await res.text();
        console.error(`[EmailFailsafe] Resend API error (${res.status}): ${errorText}`);
        return false;
      }
    } catch (err) {
      console.error("[EmailFailsafe] Network error sending email:", err);
      return false;
    }
  };

  let success = await attemptSend();

  if (!success && resendApiKey) {
    console.log("[EmailFailsafe] Retrying email dispatch in 1000ms...");
    await new Promise((resolve) => setTimeout(resolve, 1000));
    success = await attemptSend();
  }

  await updateDuressEventEmailSent(payload.eventId, success);
  return success;
}

async function updateDuressEventEmailSent(eventId: string, emailSent: boolean) {
  const { updateDuressEventRaw } = await import("./duressService");
  await updateDuressEventRaw(eventId, { email_sent: emailSent });
}
