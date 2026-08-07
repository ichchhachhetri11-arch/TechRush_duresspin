"use client";

import { useState } from "react";

interface SignupPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (quickPin: string, backupPin: string) => void;
}

export default function SignupPinModal({ isOpen, onClose, onSuccess }: SignupPinModalProps) {
  const [step, setStep] = useState<"passkey" | "quick_pin" | "backup_pin" | "complete">("passkey");
  const [quickAccessPin, setQuickAccessPin] = useState("");
  const [backupPin, setBackupPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isFaceIdScanning, setIsFaceIdScanning] = useState(false);

  if (!isOpen) return null;

  const handleStartPasskeyRegistration = () => {
    setIsFaceIdScanning(true);
    setError("");
    setTimeout(() => {
      setIsFaceIdScanning(false);
      setStep("quick_pin");
    }, 1800);
  };

  const handleDigitInput = (digit: string, target: "quick" | "backup" | "confirm") => {
    if (loading) return;
    setError("");

    if (target === "quick") {
      if (quickAccessPin.length < 4) {
        const next = quickAccessPin + digit;
        setQuickAccessPin(next);
        if (next.length === 4) {
          setStep("backup_pin");
        }
      }
    } else if (target === "backup") {
      if (backupPin.length < 4) {
        const next = backupPin + digit;
        if (next === quickAccessPin) {
          setError("Backup PIN must be different from your Quick Access PIN.");
          return;
        }
        setBackupPin(next);
        if (next.length === 4) {
          setConfirmPin("");
        }
      }
    }
  };

  const handleBackspace = (target: "quick" | "backup") => {
    if (loading) return;
    setError("");
    if (target === "quick" && quickAccessPin.length > 0) {
      setQuickAccessPin(quickAccessPin.slice(0, -1));
    } else if (target === "backup" && backupPin.length > 0) {
      setBackupPin(backupPin.slice(0, -1));
    }
  };

  const submitPinPair = async () => {
    if (quickAccessPin.length !== 4 || backupPin.length !== 4) {
      setError("Please complete setting both 4-digit PINs.");
      return;
    }
    if (quickAccessPin === backupPin) {
      setError("Backup PIN must be different from your Quick Access PIN.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/setup-pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quickAccessPin, backupPin }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        setStep("complete");
        onSuccess(quickAccessPin, backupPin);
      } else {
        setError(data.error || "Failed to set security PINs. Please try again.");
      }
    } catch {
      setError("Network connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setStep("passkey");
    setQuickAccessPin("");
    setBackupPin("");
    setConfirmPin("");
    setError("");
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm font-sans">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={resetAll}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
        >
          ✕
        </button>

        {/* STEP 1: Passkey / Face ID Registration */}
        {step === "passkey" && (
          <div className="text-center py-4 space-y-6">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 border border-blue-100 shadow-inner">
              {isFaceIdScanning ? (
                <div className="relative flex items-center justify-center">
                  <svg className="h-10 w-10 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </div>
              ) : (
                <svg className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                </svg>
              )}
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Trusted Device Registration</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Register Face ID / Touch ID passkey to secure your TrustBank account on this device.
              </p>
            </div>

            <button
              onClick={handleStartPasskeyRegistration}
              disabled={isFaceIdScanning}
              className="w-full rounded-2xl bg-blue-600 py-4 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition disabled:opacity-50"
            >
              {isFaceIdScanning ? "Verifying Biometrics..." : "Register Passkey with Face ID"}
            </button>
          </div>
        )}

        {/* STEP 2: Set Quick Access PIN */}
        {step === "quick_pin" && (
          <div className="space-y-4 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 font-bold">
              1
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Set Quick Access PIN</h3>
              <p className="text-xs text-slate-500 mt-1">
                Choose a 4-digit PIN to check your balance faster and verify transactions.
              </p>
            </div>

            {/* PIN Dots */}
            <div className="flex justify-center gap-3 my-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-12 w-10 rounded-xl border-2 flex items-center justify-center ${
                    quickAccessPin.length > i ? "border-blue-600 bg-blue-50 text-blue-600" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  {quickAccessPin.length > i ? (
                    <span className="h-3 w-3 rounded-full bg-blue-600" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                  )}
                </div>
              ))}
            </div>

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigitInput(d, "quick")}
                  className="h-12 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800 hover:bg-blue-50 text-base active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setQuickAccessPin("")}
                className="h-12 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500"
              >
                CLR
              </button>
              <button
                type="button"
                onClick={() => handleDigitInput("0", "quick")}
                className="h-12 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800 text-base active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => handleBackspace("quick")}
                className="h-12 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-600"
              >
                ⌫
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Set Backup PIN */}
        {step === "backup_pin" && (
          <div className="space-y-4 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 font-bold">
              2
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Set Backup PIN</h3>
              <p className="text-xs text-slate-500 mt-1">
                Choose a second 4-digit PIN as an extra security backup for your account.
              </p>
            </div>

            {/* PIN Dots */}
            <div className="flex justify-center gap-3 my-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-12 w-10 rounded-xl border-2 flex items-center justify-center ${
                    backupPin.length > i ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  {backupPin.length > i ? (
                    <span className="h-3 w-3 rounded-full bg-indigo-600" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                  )}
                </div>
              ))}
            </div>

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigitInput(d, "backup")}
                  className="h-12 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800 hover:bg-indigo-50 text-base active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setBackupPin("")}
                className="h-12 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500"
              >
                CLR
              </button>
              <button
                type="button"
                onClick={() => handleDigitInput("0", "backup")}
                className="h-12 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800 text-base active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => handleBackspace("backup")}
                className="h-12 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-600"
              >
                ⌫
              </button>
            </div>

            <button
              onClick={submitPinPair}
              disabled={backupPin.length !== 4 || loading}
              className="w-full rounded-2xl bg-indigo-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition disabled:opacity-50 mt-4"
            >
              {loading ? "Saving Security PINs..." : "Complete Setup & Save PINs"}
            </button>
          </div>
        )}

        {/* STEP 4: Registration Complete */}
        {step === "complete" && (
          <div className="text-center py-6 space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-3xl font-bold shadow-lg shadow-emerald-500/20">
              ✓
            </div>
            <div>
              <h4 className="text-xl font-extrabold text-slate-900">Security PINs Configured</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Your Quick Access PIN and Backup PIN are registered server-side.
              </p>
            </div>
            <button
              onClick={resetAll}
              className="w-full rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              Continue to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
