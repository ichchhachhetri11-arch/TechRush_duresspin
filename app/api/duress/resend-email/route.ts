import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSessionToken } from "@/lib/session";
import { getDuressEvents } from "@/lib/duressService";
import { sendDuressEmailAlert } from "@/lib/emailService";

export async function POST(req: NextRequest) {
  const token = req.cookies.get("admin_session_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await verifyAdminSessionToken(token);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { eventId } = body;

    if (!eventId) {
      return NextResponse.json({ error: "Event ID required" }, { status: 400 });
    }

    const events = await getDuressEvents();
    const event = events.find((e) => e.id === eventId);

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const sent = await sendDuressEmailAlert({
      eventId: event.id,
      triggeredAt: event.triggered_at,
      transactionAmount: event.transaction_amount || 0,
      transactionRecipient: event.transaction_recipient || "Target Account",
      transactionId: event.transaction_id || event.session_id,
      ipAddress: event.ip_address,
      userAgent: event.user_agent,
      location: event.location,
    });

    return NextResponse.json({ success: true, emailSent: sent });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
