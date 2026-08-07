import { NextRequest, NextResponse } from "next/server";
import { createAdminSessionToken } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const accessKey = typeof body.accessKey === "string" ? body.accessKey.trim() : "";

    const ADMIN_ACCESS_KEY = process.env.ADMIN_ACCESS_KEY || "admin123";

    if (accessKey === ADMIN_ACCESS_KEY) {
      const token = await createAdminSessionToken();

      const response = NextResponse.json({ success: true }, { status: 200 });

      response.cookies.set("admin_session_token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8, // 8 hours
      });

      return response;
    }

    return NextResponse.json(
      { success: false, error: "Invalid admin access key." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}
