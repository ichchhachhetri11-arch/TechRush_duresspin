"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import SignupPinModal from "./SignupPinModal";

export default function DuressPin() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [showDemoHelp, setShowDemoHelp] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);

  const router = useRouter();

  const handleDigit = (digit: string) => {
    if (pin.length < 4 && !loading) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setError("");

      if (nextPin.length === 4) {
        verifyPinServer(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0 && !loading) {
      setPin(pin.slice(0, -1));
      setError("");
    }
  };

  const handleClear = () => {
    if (!loading) {
      setPin("");
      setError("");
    }
  };

  const verifyPinServer = async (enteredPin: string) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: enteredPin }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setError(data.error || "Incorrect PIN. Please try again.");
        triggerShake();
        setPin("");
        setLoading(false);
      }
    } catch {
      setError("Network error. Please try again.");
      triggerShake();
      setPin("");
      setLoading(false);
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (loading) return;

      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape") {
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pin, loading]);

  return (
    <div className="mx-auto w-full max-w-md font-sans">
      {/* Brand Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-500 shadow-xl shadow-blue-500/20 ring-4 ring-white">
          <svg
            className="h-9 w-9 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.5M4.5 21V10.5"
            />
          </svg>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          TrustBank
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-500">
          Institutional Private Banking
        </p>
      </div>

      {/* Main Card */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-8 shadow-2xl shadow-blue-900/10 backdrop-blur-xl transition-transform duration-300 ${
          shake ? "animate-bounce ring-2 ring-red-400" : ""
        }`}
      >
        {/* Security Shield Banner */}
        <div className="mb-6 flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50/50 p-3.5 border border-blue-100">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0112 2.714z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold text-blue-950 uppercase tracking-wider">256-Bit Encrypted Session</p>
              <p className="text-[11px] font-medium text-blue-600">Hardware Security Verified</p>
            </div>
          </div>
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
        </div>

        {/* Title */}
        <div className="mb-6 text-center">
          <h2 className="text-xl font-bold text-slate-800">Account Access</h2>
          <p className="mt-1 text-xs text-slate-500">Enter your 4-digit PIN to open your dashboard</p>
        </div>

        {/* PIN Indicators */}
        <div className="mb-6 flex justify-center gap-4">
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <div
                key={index}
                className={`flex h-14 w-12 items-center justify-center rounded-2xl border-2 transition-all duration-200 ${
                  isFilled
                    ? "border-blue-600 bg-blue-50 text-blue-600 shadow-md shadow-blue-500/10 scale-105"
                    : "border-slate-200 bg-slate-50/50 text-slate-300"
                }`}
              >
                {isFilled ? (
                  <span className="h-3.5 w-3.5 rounded-full bg-blue-600 shadow-sm animate-pulse" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-300" />
                )}
              </div>
            );
          })}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 flex items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 border border-red-100">
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Keypad Grid */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              disabled={loading}
              className="flex h-14 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/80 text-xl font-bold text-slate-800 transition active:scale-95 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleClear}
            disabled={loading || pin.length === 0}
            className="flex h-14 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-100/60 text-xs font-bold text-slate-500 transition active:scale-95 hover:bg-slate-200 disabled:opacity-40"
          >
            CLEAR
          </button>

          <button
            type="button"
            onClick={() => handleDigit("0")}
            disabled={loading}
            className="flex h-14 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/80 text-xl font-bold text-slate-800 transition active:scale-95 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            disabled={loading || pin.length === 0}
            className="flex h-14 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-100/60 text-slate-600 transition active:scale-95 hover:bg-slate-200 disabled:opacity-40"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75L14.25 12m0 0l2.25 2.25M14.25 12l2.25-2.25M14.25 12L12 14.25m-2.58-4.92l-4.37 4.37a.75.75 0 000 1.06l4.37 4.37c.3.3.7.46 1.13.46h6.73a1.5 1.5 0 001.5-1.5V9.75a1.5 1.5 0 00-1.5-1.5h-6.73c-.43 0-.83.17-1.13.46z" />
            </svg>
          </button>
        </div>

        {/* Submit button */}
        <button
          type="button"
          onClick={() => verifyPinServer(pin)}
          disabled={pin.length !== 4 || loading}
          className="w-full relative flex items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/30 transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Opening Account...
            </span>
          ) : (
            "Authenticate Login"
          )}
        </button>

        {/* Footer info */}
        <div className="mt-6 flex items-center justify-between text-[11px] text-slate-400 font-medium border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setShowSignupModal(true)}
            className="text-indigo-600 hover:underline font-bold flex items-center gap-1"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.765z" />
            </svg>
            Setup Security PINs
          </button>
          <button
            type="button"
            onClick={() => setShowDemoHelp(!showDemoHelp)}
            className="text-blue-600 hover:underline font-semibold"
          >
            {showDemoHelp ? "Hide Demo Notes" : "Demo Guide"}
          </button>
        </div>

        {/* Demo Helper Banner */}
        {showDemoHelp && (
          <div className="mt-4 rounded-xl bg-slate-900 p-3.5 text-xs text-slate-300 font-mono space-y-1 border border-slate-700">
            <p className="text-amber-400 font-bold mb-1 font-sans text-[11px]">DEMO PIN FLOW:</p>
            <p>● <span className="text-emerald-400 font-bold">2468</span> → Quick Access PIN (Real data)</p>
            <p>● <span className="text-rose-400 font-bold">8642</span> → Backup PIN (Decoy data + alert)</p>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-xs font-medium text-slate-400">
        © 2026 TrustBank Financial Corporation. All rights reserved.
      </p>

      {/* Signup & PIN Setup Modal */}
      <SignupPinModal
        isOpen={showSignupModal}
        onClose={() => setShowSignupModal(false)}
        onSuccess={() => {
          setShowSignupModal(false);
        }}
      />
    </div>
  );
}