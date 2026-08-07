"use client";

import { useState } from "react";
import PinEntryModal, { PinEntryModalResult } from "./PinEntryModal";

interface TransferMoneyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (amount: number, recipient: string, newBalance: number) => void;
}

export default function TransferMoneyModal({
  isOpen,
  onClose,
  onSuccess,
}: TransferMoneyModalProps) {
  const [step, setStep] = useState<"details" | "pin" | "success">("details");
  const [recipient, setRecipient] = useState("Sarah Jenkins (ACC •••• 8821)");
  const [customRecipient, setCustomRecipient] = useState("");
  const [amount, setAmount] = useState("25000");
  const [error, setError] = useState("");
  const [txResult, setTxResult] = useState<{ txId: string; amount: number; recipient: string; processedAt: string } | null>(null);

  if (!isOpen) return null;

  const targetRecipient = recipient === "custom" ? customRecipient || "External Beneficiary" : recipient;
  const numericAmount = parseFloat(amount) || 0;

  const handleNextToPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setError("Please enter a valid transfer amount.");
      return;
    }
    setError("");
    setStep("pin");
  };

  const handlePinResult = (result: PinEntryModalResult) => {
    if (result.mode === "real") {
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setTxResult({
        txId: result.transactionId || `TXN_${Math.floor(100000 + Math.random() * 900000)}`,
        amount: numericAmount,
        recipient: targetRecipient,
        processedAt: nowStr,
      });
      setStep("success");
      onSuccess(numericAmount, targetRecipient, result.newBalance || 0);
    } else if (result.mode === "decoy") {
      // Show randomized non-alarming error for duress PIN attempt
      setError(result.error || "Service temporarily unavailable. Your account has not been charged.");
      setStep("details");
    }
  };

  const handleClose = () => {
    setStep("details");
    setError("");
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm font-sans animate-fadeIn">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl relative">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-600 font-bold">
                ⇄
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                {step === "details" ? "Transfer Funds" : "Transfer Successful"}
              </h3>
            </div>
            {step !== "success" && (
              <button
                onClick={handleClose}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                ✕
              </button>
            )}
          </div>

          {/* STEP 1: Details */}
          {step === "details" && (
            <form onSubmit={handleNextToPin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Select Payee / Recipient</label>
                <select
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                >
                  <option value="Sarah Jenkins (ACC •••• 8821)">Sarah Jenkins (ACC •••• 8821)</option>
                  <option value="Global Tech Corp (ACC •••• 9921)">Global Tech Corp (ACC •••• 9921)</option>
                  <option value="Apex Logistics Ltd (ACC •••• 1044)">Apex Logistics Ltd (ACC •••• 1044)</option>
                  <option value="custom">+ Add New Custom Payee</option>
                </select>
              </div>

              {recipient === "custom" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Recipient Name / Account</label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe - 44001928"
                    value={customRecipient}
                    onChange={(e) => setCustomRecipient(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Transfer Amount (INR ₹)</label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-sm font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-8 pr-4 py-3 text-lg font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-800 text-left flex items-start gap-2 animate-fadeIn">
                  <span className="text-amber-600 text-sm">⚠</span>
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-2xl bg-blue-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition"
              >
                Continue to PIN Verification →
              </button>
            </form>
          )}

          {/* STEP 2: Success Confirmation (ONLY shown for Real PIN transactions) */}
          {step === "success" && txResult && (
            <div className="text-center py-4 space-y-4 animate-fadeIn">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-3xl font-bold shadow-lg shadow-emerald-500/20 ring-4 ring-emerald-50">
                ✓
              </div>

              <div>
                <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-1">
                  Payment Processed
                </span>
                <h4 className="text-2xl font-extrabold text-slate-900">Transaction Successful</h4>
                <p className="text-xs text-slate-500 mt-1">Funds have been debited and transferred</p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-2.5 text-left">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Amount Paid</span>
                  <span className="text-lg font-black text-slate-900">₹{txResult.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Recipient</span>
                  <span className="font-bold text-slate-800">{txResult.recipient}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Reference ID</span>
                  <span className="font-mono font-bold text-blue-600">{txResult.txId}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Status & Time</span>
                  <span className="font-semibold text-emerald-600 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    Completed at {txResult.processedAt}
                  </span>
                </div>
              </div>

              <button
                onClick={handleClose}
                className="w-full rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white shadow-lg hover:bg-slate-800 transition active:scale-95"
              >
                Back to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Shared PIN Entry Modal with intent "confirm-transaction" */}
      <PinEntryModal
        isOpen={step === "pin"}
        intent="confirm-transaction"
        transactionData={{
          amount: numericAmount,
          recipient: targetRecipient,
        }}
        onClose={() => setStep("details")}
        onSuccess={handlePinResult}
      />
    </>
  );
}
