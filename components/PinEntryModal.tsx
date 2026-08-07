"use client";

import { useState, useEffect } from "react";

export type PinIntent = "reveal-balance" | "reveal-history" | "confirm-transaction";

export interface PinEntryModalResult {
  mode: "real" | "decoy";
  balance?: number;
  transactions?: any[];
  transactionId?: string;
  newBalance?: number;
  error?: string;
  intent: PinIntent;
}

interface PinEntryModalProps {
  isOpen: boolean;
  intent: PinIntent;
  transactionData?: {
    amount: number;
    recipient: string;
  };
  onClose: () => void;
  onSuccess: (result: PinEntryModalResult) => void;
  onError?: (error: string) => void;
  onFaceIdFallback?: () => void;
}

export default function PinEntryModal({
  isOpen,
  intent,
  transactionData,
  onClose,
  onSuccess,
  onError,
  onFaceIdFallback,
}: PinEntryModalProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  // Wrong PIN cooldown delay state (Task 4 Bonus Feature)
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setPin("");
      setError("");
      setLoading(false);
    }
  }, [isOpen]);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldownRemaining > 0) {
      const timer = setInterval(() => {
        setCooldownRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [cooldownRemaining]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const submitPin = async (enteredPin: string) => {
    if (enteredPin.length !== 4 || loading || cooldownRemaining > 0) return;

    setLoading(true);
    setError("");

    try {
      if (intent === "confirm-transaction") {
        const res = await fetch("/api/confirm-transaction", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pin: enteredPin,
            amount: transactionData?.amount || 5000,
            recipient: transactionData?.recipient || "Target Account",
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success) {
          onSuccess({
            mode: "real",
            transactionId: data.transactionId,
            newBalance: data.newBalance,
            intent,
          });
          setPin("");
          setFailedAttempts(0);
          onClose();
        } else {
          // If transaction returns status 503 (duress fake error)
          if (res.status === 503) {
            onSuccess({
              mode: "decoy",
              error: data.error,
              intent,
            });
            setPin("");
            setFailedAttempts(0);
            onClose();
          } else {
            handleFailedAttempt(data.error || "Incorrect PIN. Please try again.");
          }
        }
      } else {
        // Intent is "reveal-balance" or "reveal-history"
        const res = await fetch("/api/verify-pin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: enteredPin }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success) {
          onSuccess({
            mode: data.mode,
            balance: data.balance,
            transactions: data.transactions,
            intent,
          });
          setPin("");
          setFailedAttempts(0);
          onClose();
        } else {
          if (data.triggerFaceIDFallback && onFaceIdFallback) {
            onFaceIdFallback();
            onClose();
          } else {
            handleFailedAttempt(data.error || "Incorrect PIN. Please try again.");
          }
        }
      }
    } catch {
      handleFailedAttempt("Network connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFailedAttempt = (errMsg: string) => {
    const nextAttempts = failedAttempts + 1;
    setFailedAttempts(nextAttempts);

    // Apply incremental cooldown delays after 3 wrong attempts (10s, 30s, 60s)
    let delay = 0;
    if (nextAttempts === 3) delay = 10;
    else if (nextAttempts === 4) delay = 30;
    else if (nextAttempts >= 5) delay = 60;

    if (delay > 0) {
      setCooldownRemaining(delay);
      setError(`Too many incorrect PIN attempts. Cooldown active: wait ${delay}s.`);
    } else {
      setError(errMsg);
    }

    if (onError) onError(errMsg);
    triggerShake();
    setPin("");
  };

  const handleDigit = (digit: string) => {
    if (pin.length < 4 && !loading && cooldownRemaining === 0) {
      const next = pin + digit;
      setPin(next);
      setError("");
      if (next.length === 4) {
        submitPin(next);
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0 && !loading && cooldownRemaining === 0) {
      setPin((prev) => prev.slice(0, -1));
      setError("");
    }
  };

  const handleClear = () => {
    if (!loading && cooldownRemaining === 0) {
      setPin("");
      setError("");
    }
  };

  // Physical Keyboard Input Listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (loading || cooldownRemaining > 0) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        if (pin.length < 4) {
          const next = pin + e.key;
          setPin(next);
          setError("");
          if (next.length === 4) {
            submitPin(next);
          }
        }
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (pin.length === 4) {
          submitPin(pin);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, pin, loading, cooldownRemaining]);

  if (!isOpen) return null;

  const modalTitle =
    intent === "reveal-balance"
      ? "Authenticate Balance Reveal"
      : intent === "reveal-history"
      ? "Authenticate Activity History"
      : "Confirm Transaction PIN";

  const modalDescription =
    intent === "reveal-balance"
      ? "Enter your 4-digit PIN to reveal liquid account balance"
      : intent === "reveal-history"
      ? "Enter your 4-digit PIN to view detailed transaction activity"
      : `Enter your 4-digit PIN to confirm ₹${(transactionData?.amount || 0).toLocaleString("en-IN")} payment`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm font-sans animate-fadeIn">
      <div
        className={`w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl relative text-center transition-transform duration-300 ${
          shake ? "animate-bounce ring-2 ring-red-400" : ""
        }`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
        >
          ✕
        </button>

        {/* Header Icon */}
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 font-bold shadow-sm">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
        </div>

        <h2 className="text-lg font-extrabold text-slate-900">{modalTitle}</h2>
        <p className="text-xs text-slate-500 mt-1">{modalDescription}</p>

        {/* PIN Indicators */}
        <div className="my-5 flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => {
            const isFilled = pin.length > i;
            return (
              <div
                key={i}
                className={`flex h-12 w-10 items-center justify-center rounded-xl border-2 transition-all ${
                  isFilled ? "border-blue-600 bg-blue-50 text-blue-600 scale-105" : "border-slate-200 bg-slate-50"
                }`}
              >
                {isFilled ? (
                  <span className="h-3 w-3 rounded-full bg-blue-600" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-300" />
                )}
              </div>
            );
          })}
        </div>

        {/* Error / Cooldown Banner */}
        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-600 border border-red-100 flex items-center justify-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              disabled={loading || cooldownRemaining > 0}
              className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-base font-bold text-slate-800 transition active:scale-95 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-50"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleClear}
            disabled={loading || pin.length === 0 || cooldownRemaining > 0}
            className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500 disabled:opacity-40"
          >
            CLR
          </button>

          <button
            type="button"
            onClick={() => handleDigit("0")}
            disabled={loading || cooldownRemaining > 0}
            className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-base font-bold text-slate-800 transition active:scale-95 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-50"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            disabled={loading || pin.length === 0 || cooldownRemaining > 0}
            className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 disabled:opacity-40"
          >
            ⌫
          </button>
        </div>

        <button
          type="button"
          onClick={() => submitPin(pin)}
          disabled={pin.length !== 4 || loading || cooldownRemaining > 0}
          className="w-full rounded-2xl bg-blue-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition disabled:bg-slate-300"
        >
          {loading
            ? "Verifying PIN..."
            : cooldownRemaining > 0
            ? `Cooldown Active (${cooldownRemaining}s)`
            : "Submit PIN"}
        </button>

        <p className="mt-3 text-[10px] text-slate-400 font-medium">
          Physical keyboard active · Press Enter to Submit
        </p>
      </div>
    </div>
  );
}
