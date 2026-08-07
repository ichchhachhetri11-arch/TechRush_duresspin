import { NextRequest, NextResponse } from "next/server";
import { verifyPinUnified, ensureMinTiming, handleDuressTrigger } from "@/lib/pinManager";
import { processRealTransaction } from "@/lib/transactionService";
import { getRandomFakeError } from "@/lib/errorPool";

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await req.json().catch(() => ({}));
    const enteredPin = typeof body.pin === "string" ? body.pin.trim() : "";
    const amount = typeof body.amount === "number" && body.amount > 0 ? body.amount : 5000;
    const recipient = typeof body.recipient === "string" && body.recipient.trim() ? body.recipient.trim() : "Target Account";

    const pinType = verifyPinUnified(enteredPin);

    // BRANCH 1: Invalid PIN
    if (pinType === "invalid") {
      await ensureMinTiming(startTime, 250);
      return NextResponse.json(
        { success: false, error: "Incorrect Transaction PIN. Please try again." },
        { status: 401 }
      );
    }

    // BRANCH 2: Duress PIN
    if (pinType === "duress") {
      const transactionId = `TXN_${Math.floor(100000 + Math.random() * 900000)}`;
      const ip =
        req.headers.get("x-forwarded-for")?.split(",")[0] ||
        req.headers.get("x-real-ip") ||
        "127.0.0.1";
      const userAgent = req.headers.get("user-agent") || "Browser/Client";
      const sessionId = `sess_tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      // Async duress event logging + 5-min rate-limited email trigger
      handleDuressTrigger({
        ip,
        userAgent,
        sessionId,
        amount,
        recipient,
        transactionId,
      });

      await ensureMinTiming(startTime, 250);

      // Return randomized fake error — processRealTransaction() is NEVER called
      const fakeError = getRandomFakeError();
      return NextResponse.json(
        { success: false, error: fakeError },
        { status: 503 }
      );
    }

    // BRANCH 3: Real PIN (Syntactically reachable ONLY when pinType === "real")
    const result = await processRealTransaction({ amount, recipient });
    await ensureMinTiming(startTime, 250);

    return NextResponse.json(
      {
        success: true,
        transactionId: result.transactionId,
        newBalance: result.newBalance,
        processedAt: result.processedAt,
      },
      { status: 200 }
    );
  } catch (error: any) {
    await ensureMinTiming(startTime, 250);
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected transaction error occurred." },
      { status: 500 }
    );
  }
}
