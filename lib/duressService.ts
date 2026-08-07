import { supabaseRestCall, getSupabaseConfig } from "./supabase";

export interface DuressEvent {
  id: string;
  triggered_at: string;
  ip_address: string | null;
  user_agent: string | null;
  session_id: string;
  location: string | null;
  status: "new" | "acknowledged" | "resolved";
  notes: string | null;
  transaction_amount?: number | null;
  transaction_recipient?: string | null;
  transaction_id?: string | null;
  email_sent?: boolean;
  severity?: "STANDARD" | "HIGH";
}

// Known trusted IP/device store for escalation checks
const TRUSTED_IPS = new Set(["127.0.0.1", "192.168.1.1"]);
const TRUSTED_DEVICES = new Set(["Standard Trusted Mobile"]);

// In-memory fallback store for local dev
const memoryDuressEvents: DuressEvent[] = [
  {
    id: "evt_demo_seed_1",
    triggered_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    ip_address: "192.168.1.104",
    user_agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15",
    session_id: "sess_demo_8832",
    location: "Mumbai, IN",
    status: "new",
    notes: "High priority silent alert during forced ₹50,000 transfer.",
    transaction_amount: 50000,
    transaction_recipient: "Global Tech Corp (ACC •••• 9921)",
    transaction_id: "TXN_774921",
    email_sent: true,
    severity: "HIGH",
  },
];

/**
 * Record a new silent duress event with automatic severity escalation
 * for new/untrusted IP or device combinations.
 */
export async function recordDuressEvent(data: {
  ip_address?: string | null;
  user_agent?: string | null;
  session_id: string;
  location?: string | null;
  transaction_amount?: number;
  transaction_recipient?: string;
  transaction_id?: string;
}): Promise<DuressEvent> {
  const cleanIp = data.ip_address || "127.0.0.1 (Localhost)";
  const cleanUserAgent = data.user_agent || "Unknown device";

  // Escalation Check: If IP or User-Agent is new/unseen, flag as HIGH severity
  const isUntrusted = !TRUSTED_IPS.has(cleanIp) || !TRUSTED_DEVICES.has(cleanUserAgent);
  const severity: "STANDARD" | "HIGH" = isUntrusted ? "HIGH" : "STANDARD";

  const newEvent: DuressEvent = {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `event_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    triggered_at: new Date().toISOString(),
    ip_address: cleanIp,
    user_agent: cleanUserAgent,
    session_id: data.session_id,
    location: data.location || "Mumbai, IN (Simulated Geo)",
    status: "new",
    notes: isUntrusted ? "HIGH SEVERITY: Duress triggered from new/untrusted device or IP." : null,
    transaction_amount: data.transaction_amount || 0,
    transaction_recipient: data.transaction_recipient || "Unknown Recipient",
    transaction_id: data.transaction_id || `TXN_${Math.floor(100000 + Math.random() * 900000)}`,
    email_sent: false,
    severity,
  };

  if (getSupabaseConfig()) {
    const { data: inserted, error } = await supabaseRestCall<DuressEvent[]>("duress_events", {
      method: "POST",
      body: newEvent,
    });

    if (!error && inserted && inserted.length > 0) {
      return inserted[0];
    }
  }

  // Fallback to in-memory store
  memoryDuressEvents.unshift(newEvent);
  return newEvent;
}

/**
 * Fetch all duress events sorted newest first
 */
export async function getDuressEvents(): Promise<DuressEvent[]> {
  if (getSupabaseConfig()) {
    const { data, error } = await supabaseRestCall<DuressEvent[]>(
      "duress_events?select=*&order=triggered_at.desc"
    );

    if (!error && data) {
      return data;
    }
  }

  return [...memoryDuressEvents];
}

/**
 * Check if an email alert was sent within the rate-limit window (default 5 minutes / 300,000ms)
 */
export async function isRecentEmailAlertSent(windowMs: number = 5 * 60 * 1000): Promise<boolean> {
  const events = await getDuressEvents();
  const cutoff = Date.now() - windowMs;
  return events.some(
    (e) => e.email_sent === true && new Date(e.triggered_at).getTime() >= cutoff
  );
}

export async function updateDuressEvent(
  id: string,
  updates: { status?: "new" | "acknowledged" | "resolved"; notes?: string | null }
): Promise<DuressEvent | null> {
  return updateDuressEventRaw(id, updates);
}

/**
 * Low-level update function
 */
export async function updateDuressEventRaw(
  id: string,
  updates: Partial<DuressEvent>
): Promise<DuressEvent | null> {
  if (getSupabaseConfig()) {
    const { data, error } = await supabaseRestCall<DuressEvent[]>(
      `duress_events?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: updates,
      }
    );

    if (!error && data && data.length > 0) {
      return data[0];
    }
  }

  // In-memory update fallback
  const idx = memoryDuressEvents.findIndex((e) => e.id === id);
  if (idx !== -1) {
    memoryDuressEvents[idx] = { ...memoryDuressEvents[idx], ...updates };
    return memoryDuressEvents[idx];
  }

  return null;
}
