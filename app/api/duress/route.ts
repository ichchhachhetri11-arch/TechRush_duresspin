import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSessionToken } from "@/lib/session";
import { getDuressEvents, updateDuressEvent } from "@/lib/duressService";

async function isAuthorizedAdmin(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get("admin_session_token")?.value;
  if (!token) return false;
  const session = await verifyAdminSessionToken(token);
  return session !== null;
}

export async function GET(req: NextRequest) {
  const authorized = await isAuthorizedAdmin(req);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const events = await getDuressEvents();
  return NextResponse.json({ events });
}

export async function PATCH(req: NextRequest) {
  const authorized = await isAuthorizedAdmin(req);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, status, notes } = body;

    if (!id) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 });
    }

    const updated = await updateDuressEvent(id, { status, notes });
    if (!updated) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, event: updated });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
