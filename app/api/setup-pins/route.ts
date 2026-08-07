import { NextRequest, NextResponse } from "next/server";
import { setPinConfig, ensureMinTiming } from "@/lib/pinManager";

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await req.json().catch(() => ({}));
    const quickAccessPin = typeof body.quickAccessPin === "string" ? body.quickAccessPin.trim() : "";
    const backupPin = typeof body.backupPin === "string" ? body.backupPin.trim() : "";

    if (!/^\d{4}$/.test(quickAccessPin) || !/^\d{4}$/.test(backupPin)) {
      await ensureMinTiming(startTime);
      return NextResponse.json(
        { success: false, error: "Both PINs must be exactly 4 numeric digits." },
        { status: 400 }
      );
    }

    if (quickAccessPin === backupPin) {
      await ensureMinTiming(startTime);
      return NextResponse.json(
        { success: false, error: "Quick Access PIN and Backup PIN cannot be identical." },
        { status: 400 }
      );
    }

    // Save PIN pair server-side only
    setPinConfig(quickAccessPin, backupPin);

    await ensureMinTiming(startTime);

    return NextResponse.json({
      success: true,
      message: "PIN security configuration updated successfully.",
    });
  } catch (error) {
    await ensureMinTiming(startTime);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred during PIN setup." },
      { status: 500 }
    );
  }
}
