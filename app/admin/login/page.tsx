"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [accessKey, setAccessKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessKey) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessKey }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.error || "Invalid access key");
        setLoading(false);
      }
    } catch {
      setError("Network error. Try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#070a12] text-slate-100 flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background decoration */}
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-rose-600/10 blur-[120px]" />
      <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">
        {/* Ops logo */}
        <div className="mb-8 text-center">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-600 to-indigo-600 shadow-xl shadow-rose-600/20 border border-rose-400/30">
            <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0112 2.714zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-white uppercase font-mono">
            CYBER OPS CENTER
          </h1>
          <p className="mt-1 text-xs text-slate-400 font-mono">
            TrustBank Duress Monitoring Portal
          </p>
        </div>

        {/* Card */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 font-mono">
                Admin Access Key
              </label>
              <input
                type="password"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder="Enter access key..."
                className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-sm text-white placeholder-slate-600 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 font-mono transition"
                autoFocus
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400 font-medium">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !accessKey}
              className="w-full rounded-2xl bg-gradient-to-r from-rose-600 to-indigo-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-600/30 hover:from-rose-500 hover:to-indigo-500 transition active:scale-[0.99] disabled:opacity-50 font-mono"
            >
              {loading ? "AUTHENTICATING..." : "ACCESS MONITORING PORTAL"}
            </button>
          </form>

          <div className="mt-6 text-center text-[11px] text-slate-500 font-mono border-t border-slate-800 pt-4">
            Default Key: <code className="text-slate-300 font-bold">admin123</code>
          </div>
        </div>
      </div>
    </main>
  );
}
