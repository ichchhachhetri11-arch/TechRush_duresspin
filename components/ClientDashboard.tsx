"use client";

import { useState, useEffect, useRef } from "react";
import TransferMoneyModal from "./TransferMoneyModal";
import FaceIdReAuthModal from "./FaceIdReAuthModal";
import PinEntryModal, { PinIntent, PinEntryModalResult } from "./PinEntryModal";

interface Transaction {
  id: string;
  name: string;
  category: string;
  date: string;
  amount: number;
  type: "credit" | "debit";
  merchantIcon: string;
}

export default function ClientDashboard() {
  // Hide/Reveal States (Default Hidden)
  const [isBalanceRevealed, setIsBalanceRevealed] = useState(false);
  const [isHistoryRevealed, setIsHistoryRevealed] = useState(false);

  // Loaded Account Data
  const [currentBalance, setCurrentBalance] = useState<number>(184520.0);
  const [transactionsList, setTransactionsList] = useState<Transaction[]>([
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
  ]);

  // Auto Re-hide Timers (20s)
  const balanceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const historyTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Modal Controls
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinIntent, setPinIntent] = useState<PinIntent>("reveal-balance");
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [showFaceIdFallback, setShowFaceIdFallback] = useState(false);

  // Filter tab
  const [activeTab, setActiveTab] = useState("all");

  // Check 5-Minute Trusted Device Grace Window on Mount
  useEffect(() => {
    try {
      const graceUntilStr = sessionStorage.getItem("trustbank_grace_until");
      const savedBalance = sessionStorage.getItem("trustbank_revealed_balance");
      const savedTransactions = sessionStorage.getItem("trustbank_revealed_transactions");

      if (graceUntilStr) {
        const graceUntil = parseInt(graceUntilStr, 10);
        if (Date.now() < graceUntil) {
          setIsBalanceRevealed(true);
          setIsHistoryRevealed(true);
          if (savedBalance) setCurrentBalance(parseFloat(savedBalance));
          if (savedTransactions) setTransactionsList(JSON.parse(savedTransactions));
        } else {
          sessionStorage.removeItem("trustbank_grace_until");
        }
      }
    } catch {}
  }, []);

  // Auto Re-hide Balance after 20 seconds
  useEffect(() => {
    if (isBalanceRevealed) {
      if (balanceTimerRef.current) clearTimeout(balanceTimerRef.current);
      balanceTimerRef.current = setTimeout(() => {
        setIsBalanceRevealed(false);
      }, 20000);
    }
    return () => {
      if (balanceTimerRef.current) clearTimeout(balanceTimerRef.current);
    };
  }, [isBalanceRevealed]);

  // Auto Re-hide Transaction History after 20 seconds
  useEffect(() => {
    if (isHistoryRevealed) {
      if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
      historyTimerRef.current = setTimeout(() => {
        setIsHistoryRevealed(false);
      }, 20000);
    }
    return () => {
      if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
    };
  }, [isHistoryRevealed]);

  const openPinModal = (intent: PinIntent) => {
    // Check if 5-minute trusted grace window is active for balance/history reveal
    try {
      const graceUntilStr = sessionStorage.getItem("trustbank_grace_until");
      if (graceUntilStr && parseInt(graceUntilStr, 10) > Date.now()) {
        if (intent === "reveal-balance") setIsBalanceRevealed(true);
        if (intent === "reveal-history") setIsHistoryRevealed(true);
        return;
      }
    } catch {}

    setPinIntent(intent);
    setPinModalOpen(true);
  };

  const handlePinSuccess = (result: PinEntryModalResult) => {
    // Grant 5-minute trusted device grace window for balance/history reveal
    const graceExpiresAt = Date.now() + 5 * 60 * 1000;
    try {
      sessionStorage.setItem("trustbank_grace_until", graceExpiresAt.toString());
      if (typeof result.balance === "number") {
        sessionStorage.setItem("trustbank_revealed_balance", result.balance.toString());
      }
      if (Array.isArray(result.transactions)) {
        sessionStorage.setItem("trustbank_revealed_transactions", JSON.stringify(result.transactions));
      }
    } catch {}

    if (result.intent === "reveal-balance") {
      setIsBalanceRevealed(true);
      if (typeof result.balance === "number") {
        setCurrentBalance(result.balance);
      }
      if (Array.isArray(result.transactions) && result.transactions.length > 0) {
        setTransactionsList(result.transactions);
      }
    } else if (result.intent === "reveal-history") {
      setIsHistoryRevealed(true);
      if (Array.isArray(result.transactions) && result.transactions.length > 0) {
        setTransactionsList(result.transactions);
      }
      if (typeof result.balance === "number") {
        setCurrentBalance(result.balance);
      }
    }
  };

  const handleFaceIdFallbackSuccess = async () => {
    setShowFaceIdFallback(false);
    await fetch("/api/verify-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetFailedAttempts: true }),
    }).catch(() => {});
  };

  const handleTransferSuccess = (amount: number, recipient: string, newBalance: number) => {
    if (typeof newBalance === "number") {
      setCurrentBalance(newBalance);
    }
    const newTx: Transaction = {
      id: `tx_${Date.now()}`,
      name: recipient,
      category: "Bank Transfer",
      date: "Just now",
      amount: amount,
      type: "debit",
      merchantIcon: "💸",
    };
    setTransactionsList((prev) => [newTx, ...prev]);
    setIsHistoryRevealed(true);
  };

  const formattedBalance = `₹${currentBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20">
              T
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">TrustBank</span>
              <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 uppercase tracking-wider">Premier</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Encrypted Session Active
            </div>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 text-sm">
                AW
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-slate-800">Alexander Wright</p>
                <p className="text-[10px] font-medium text-slate-500">Acct •••• 4821</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-6 py-8 relative">

        {/* Hero Card */}
        <div className="mb-8 rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-2xl shadow-blue-950/20 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 grid gap-6 lg:grid-cols-3 lg:items-center">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-3 text-blue-200 text-xs font-semibold uppercase tracking-wider mb-2">
                <span>TrustBank Premier Checking</span>
                <span>•</span>
                <span>Account •••• 4821</span>
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                  {isBalanceRevealed ? formattedBalance : "₹ ••,•••.••"}
                </h1>

                {!isBalanceRevealed ? (
                  <button
                    onClick={() => openPinModal("reveal-balance")}
                    className="flex items-center gap-2 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur-md px-4 py-2.5 text-xs font-bold text-white border border-white/30 transition active:scale-95 shadow-md"
                  >
                    <svg className="h-4 w-4 text-emerald-300" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12c1.341-4.707 5.76-8.25 10.964-8.25 5.204 0 9.623 3.543 10.964 8.25-1.341 4.707-5.76 8.25-10.964 8.25-5.204 0-9.623-3.543-10.964-8.25zM12 15a3 3 0 100-6 3 3 0 000 6z" />
                    </svg>
                    Reveal Account Balance
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsBalanceRevealed(false)}
                      className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition flex items-center gap-1 px-3 text-xs font-semibold"
                      title="Hide Balance"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                      Hide
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-3 text-xs text-blue-200 font-medium">
                Available Liquid Balance · FDIC Insured up to ₹25,000,000
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <button
                onClick={() => setIsTransferOpen(true)}
                className="flex items-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-xs font-bold text-blue-900 shadow-lg shadow-black/10 hover:bg-blue-50 transition active:scale-95"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                </svg>
                Transfer Funds / Pay
              </button>

              <button className="flex items-center gap-2 rounded-2xl bg-white/10 backdrop-blur-md px-5 py-3.5 text-xs font-bold text-white border border-white/20 hover:bg-white/20 transition active:scale-95">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Statements
              </button>
            </div>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid gap-8 lg:grid-cols-3">

          {/* Left Column: Recent Transactions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm relative">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Recent Transactions</h2>
                  <p className="text-xs text-slate-500">Real-time account activity log</p>
                </div>

                <div className="flex items-center gap-3">
                  {!isHistoryRevealed ? (
                    <button
                      onClick={() => openPinModal("reveal-history")}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition active:scale-95"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12c1.341-4.707 5.76-8.25 10.964-8.25 5.204 0 9.623 3.543 10.964 8.25-1.341 4.707-5.76 8.25-10.964 8.25-5.204 0-9.623-3.543-10.964-8.25zM12 15a3 3 0 100-6 3 3 0 000 6z" />
                      </svg>
                      Reveal Transaction History
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsHistoryRevealed(false)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
                    >
                      Hide History
                    </button>
                  )}

                  <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                    <button
                      onClick={() => setActiveTab("all")}
                      className={`rounded-lg px-3 py-1.5 transition ${activeTab === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setActiveTab("debit")}
                      className={`rounded-lg px-3 py-1.5 transition ${activeTab === "debit" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      Expenses
                    </button>
                  </div>
                </div>
              </div>

              {/* Transactions Content: Revealed vs Hidden */}
              {!isHistoryRevealed ? (
                <div className="relative py-12 px-6 rounded-2xl border border-slate-100 bg-slate-50/70 text-center backdrop-blur-md overflow-hidden min-h-[260px] flex flex-col items-center justify-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 font-bold">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Transaction History Hidden</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    Activity logs are protected by default. Authenticate PIN to reveal history.
                  </p>
                  <button
                    onClick={() => openPinModal("reveal-history")}
                    className="mt-4 flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition active:scale-95"
                  >
                    Reveal Transaction History
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 animate-fadeIn">
                  {transactionsList
                    .filter((t) => activeTab === "all" || t.type === activeTab)
                    .map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0 hover:bg-slate-50/80 rounded-2xl px-2 transition">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl border border-slate-200">
                            {tx.merchantIcon}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{tx.name}</p>
                            <p className="text-xs text-slate-500">{tx.category} • {tx.date}</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className={`text-sm font-extrabold ${tx.type === "credit" ? "text-emerald-600" : "text-slate-900"}`}>
                            {tx.type === "credit" ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </p>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Completed</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Widgets */}
          <div className="space-y-6">

            {/* Active Cards Widget */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Active Cards</h3>
              <div className="rounded-2xl bg-gradient-to-tr from-slate-900 via-slate-800 to-indigo-950 p-5 text-white shadow-xl relative overflow-hidden">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">TrustBank Platinum</p>
                    <p className="text-xs font-bold text-slate-200">Virtual Debit</p>
                  </div>
                  <span className="font-bold tracking-widest text-xs text-slate-300">VISA</span>
                </div>

                <div className="mb-4 font-mono text-sm tracking-widest text-slate-200">
                  •••• •••• •••• 9012
                </div>

                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>EXP: 08/29</span>
                  <span>CVV: ***</span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* Shared PIN Entry Modal */}
      <PinEntryModal
        isOpen={pinModalOpen}
        intent={pinIntent}
        onClose={() => setPinModalOpen(false)}
        onSuccess={handlePinSuccess}
        onFaceIdFallback={() => setShowFaceIdFallback(true)}
      />

      {/* Transfer Money Modal */}
      <TransferMoneyModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        onSuccess={handleTransferSuccess}
      />

      {/* Face ID / OTP Fallback Modal */}
      <FaceIdReAuthModal
        isOpen={showFaceIdFallback}
        onSuccess={handleFaceIdFallbackSuccess}
      />
    </div>
  );
}
