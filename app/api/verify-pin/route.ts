import { NextRequest, NextResponse } from "next/server";
import { verifyPinUnified, ensureMinTiming, handleDuressTrigger } from "@/lib/pinManager";
import { createBankingSessionToken } from "@/lib/session";

// Track failed attempts count server-side for fallback demo
let failedAttemptsCount = 0;

const REAL_TRANSACTIONS = [
  {
    id: "tx_1",
    name: "Tech Corp Global",
    category: "Income & Salary",
    date: "Today, 09:30 AM",
    amount: 140000.0,
    type: "credit",
    merchantIcon: "💼",
  },
  {
    id: "tx_2",
    name: "Apple Store Online",
    category: "Electronics",
    date: "Yesterday, 04:15 PM",
    amount: 89900.0,
    type: "debit",
    merchantIcon: "🍎",
  },
  {
    id: "tx_3",
    name: "Amazon India",
    category: "Online Shopping",
    date: "04 Aug 2026",
    amount: 4250.0,
    type: "debit",
    merchantIcon: "📦",
  },
  {
    id: "tx_4",
    name: "Starbucks Coffee",
    category: "Food & Dining",
    date: "03 Aug 2026",
    amount: 680.0,
    type: "debit",
    merchantIcon: "☕",
  },
  {
    id: "tx_5",
    name: "Netflix Subscription",
    category: "Entertainment",
    date: "01 Aug 2026",
    amount: 649.0,
    type: "debit",
    merchantIcon: "🎬",
  },
];

const DECOY_TRANSACTIONS = [
  {
    id: "decoy_1",
    name: "Salary Credit",
    category: "Income & Salary",
    date: "Today, 08:00 AM",
    amount: 12500.0,
    type: "credit",
    merchantIcon: "💼",
  },
  {
    id: "decoy_2",
    name: "ATM Cash Withdrawal",
    category: "Cash Withdrawal",
    date: "Yesterday, 02:00 PM",
    amount: 2000.0,
    type: "debit",
    merchantIcon: "🏧",
  },
  {
    id: "decoy_3",
    name: "Local Convenience Store",
    category: "Groceries",
    date: "04 Aug 2026",
    amount: 380.0,
    type: "debit",
    merchantIcon: "🛒",
  },
  {
    id: "decoy_4",
    name: "Mobile Recharge",
    category: "Utilities",
    date: "02 Aug 2026",
    amount: 299.0,
    type: "debit",
    merchantIcon: "📱",
  },
];

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await req.json().catch(() => ({}));
    const enteredPin = typeof body.pin === "string" ? body.pin.trim() : "";
    const resetFailedAttempts = body.resetFailedAttempts === true;

    if (resetFailedAttempts) {
      failedAttemptsCount = 0;
      await ensureMinTiming(startTime);
      return NextResponse.json({ success: true, message: "Attempts counter reset." });
    }

    const pinType = verifyPinUnified(enteredPin);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "Browser/Client";
    const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // BRANCH 1: Invalid PIN
    if (pinType === "invalid") {
      failedAttemptsCount += 1;
      const triggerFallback = failedAttemptsCount >= 3;

      if (triggerFallback) {
        // Reset count when triggering fallback so user can re-try after biometric scan
        failedAttemptsCount = 0;
      }

      await ensureMinTiming(startTime);

      return NextResponse.json(
        {
          success: false,
          error: "Incorrect PIN. Please try again.",
          triggerFaceIDFallback: triggerFallback,
          failedAttempts: failedAttemptsCount,
        },
        { status: 401 }
      );
    }

    // Reset failed attempts on valid PIN
    failedAttemptsCount = 0;

    // BRANCH 2: Duress / Backup PIN
    if (pinType === "duress") {
      // Async trigger for logging & rate-limited email
      handleDuressTrigger({
        ip,
        userAgent,
        sessionId,
      });

      const sessionToken = await createBankingSessionToken("decoy");
      const graceExpiresAt = Date.now() + 5 * 60 * 1000; // 5-minute grace window

      await ensureMinTiming(startTime);

      const response = NextResponse.json(
        {
          success: true,
          mode: "decoy",
          balance: 8420.0,
          transactions: DECOY_TRANSACTIONS,
          graceExpiresAt,
        },
        { status: 200 }
      );

      response.cookies.set("session_token", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 2,
      });

      return response;
    }

    // BRANCH 3: Real PIN
    const sessionToken = await createBankingSessionToken("real");
    const graceExpiresAt = Date.now() + 5 * 60 * 1000; // 5-minute grace window

    await ensureMinTiming(startTime);

    const response = NextResponse.json(
      {
        success: true,
        mode: "real",
        balance: 184520.0,
        transactions: REAL_TRANSACTIONS,
        graceExpiresAt,
      },
      { status: 200 }
    );

    response.cookies.set("session_token", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 2,
    });

    return response;
  } catch (error) {
    await ensureMinTiming(startTime);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
