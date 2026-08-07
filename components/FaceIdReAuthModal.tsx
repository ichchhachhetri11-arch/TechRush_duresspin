"use client";

import { useState } from "react";

interface FaceIdReAuthModalProps {
  isOpen: boolean;
  onSuccess: () => void;
}

export default function FaceIdReAuthModal({ isOpen, onSuccess }: FaceIdReAuthModalProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [mode, setMode] = useState<"faceid" | "otp">("faceid");
  const [otpCode, setOtpCode] = useState("");

  if (!isOpen) return null;

  const handleScanFaceId = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      onSuccess();
    }, 2000);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length === 6) {
      setIsScanning(true);
      setTimeout(() => {
        setIsScanning(false);
        onSuccess();
      }, 1200);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-md font-sans animate-fadeIn">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl relative text-center">
        {/* Warning Badge */}
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 font-bold border border-amber-200">
          <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>

        <h3 className="text-xl font-extrabold text-slate-900">Biometric Re-authentication Required</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
          Too many incorrect PIN attempts. Your account is not locked. Re-authenticate using Face ID or SMS OTP to reset PIN access.
        </p>

        {mode === "faceid" ? (
          <div className="my-6 space-y-4">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 border border-blue-200 relative">
              {isScanning ? (
                <div className="relative flex flex-col items-center gap-2">
                  <svg className="h-10 w-10 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Scanning...</span>
                </div>
              ) : (
                <svg className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                </svg>
              )}
            </div>

            <button
              onClick={handleScanFaceId}
              disabled={isScanning}
              className="w-full rounded-2xl bg-blue-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition disabled:opacity-50"
            >
              {isScanning ? "Scanning Face ID..." : "Verify Face ID Biometrics"}
            </button>

            <button
              onClick={() => setMode("otp")}
              className="text-xs text-slate-500 hover:text-blue-600 underline font-semibold"
            >
              Use 6-Digit SMS OTP Instead
            </button>
          </div>
        ) : (
          <form onSubmit={handleVerifyOtp} className="my-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Enter 6-Digit SMS Security Code</label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="w-full text-center tracking-widest text-lg font-mono font-bold rounded-2xl border border-slate-200 bg-slate-50 py-3 text-slate-900 outline-none focus:border-blue-500"
                required
              />
              <p className="text-[11px] text-slate-400 mt-1">Sent to trusted phone ending in ••82</p>
            </div>

            <button
              type="submit"
              disabled={otpCode.length !== 6 || isScanning}
              className="w-full rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white shadow-lg hover:bg-slate-800 transition disabled:opacity-50"
            >
              {isScanning ? "Verifying OTP..." : "Verify OTP & Reset PIN Entry"}
            </button>

            <button
              type="button"
              onClick={() => setMode("faceid")}
              className="text-xs text-blue-600 hover:underline font-semibold"
            >
              Back to Face ID
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
