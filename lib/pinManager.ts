import { recordDuressEvent, isRecentEmailAlertSent } from "@/lib/duressService";
import { sendDuressEmailAlert } from "@/lib/emailService";

let serverRealPin = process.env.REAL_PIN || "2468";
let serverBackupPin = process.env.DURESS_PIN || "8642";

export function getPinConfig() {
  return {
    realPin: serverRealPin,
    backupPin: serverBackupPin,
  };
}

export function setPinConfig(quickAccessPin: string, backupPin: string) {
  if (quickAccessPin && quickAccessPin.length === 4) {
    serverRealPin = quickAccessPin;
  }
  if (backupPin && backupPin.length === 4) {
    serverBackupPin = backupPin;
  }
}

export type UnifiedPinType = "real" | "duress" | "invalid";

export function verifyPinUnified(enteredPin: string): UnifiedPinType {
  const cleanPin = typeof enteredPin === "string" ? enteredPin.trim() : "";
  const { realPin, backupPin } = getPinConfig();

  if (cleanPin === realPin) {
    return "real";
  }
  if (cleanPin === backupPin) {
    return "duress";
  }
  return "invalid";
}

export async function ensureMinTiming(startTime: number, minMs = 250): Promise<void> {
  const elapsed = Date.now() - startTime;
  if (elapsed < minMs) {
    await new Promise((resolve) => setTimeout(resolve, minMs - elapsed));
  }
}

export async function handleDuressTrigger(params: {
  ip: string;
  userAgent: string;
  sessionId: string;
  amount?: number;
  recipient?: string;
  transactionId?: string;
}) {
  const transactionId = params.transactionId || `VIEW_${Math.floor(100000 + Math.random() * 900000)}`;

  try {
    const event = await recordDuressEvent({
      ip_address: params.ip,
      user_agent: params.userAgent,
      session_id: params.sessionId,
      location: "Mumbai, IN (Simulated Geo)",
      transaction_amount: params.amount || 0,
      transaction_recipient: params.recipient || "Balance & History View Access",
      transaction_id: transactionId,
    });

    const recentlySent = await isRecentEmailAlertSent(5 * 60 * 1000);
    if (!recentlySent) {
      sendDuressEmailAlert({
        eventId: event.id,
        triggeredAt: event.triggered_at,
        transactionAmount: params.amount || 0,
        transactionRecipient: params.recipient || "Balance & History View Access",
        transactionId: transactionId,
        ipAddress: params.ip,
        userAgent: params.userAgent,
        location: event.location,
        severity: event.severity,
      }).catch((err) => {
        console.error("[UnifiedPin] Async email alert error:", err);
      });
    } else {
      console.log("[UnifiedPin] Duress event logged; email alert suppressed (5-min rate limit).");
    }
  } catch (err) {
    console.error("[UnifiedPin] Error recording duress event:", err);
  }
}
