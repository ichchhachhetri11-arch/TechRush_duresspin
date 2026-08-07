"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DuressEvent } from "@/lib/duressService";

export default function AdminDashboardClient() {
  const router = useRouter();
  const [events, setEvents] = useState<DuressEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<DuressEvent | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch("/api/duress");
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
        setLastRefreshed(new Date());
      } else if (res.status === 401) {
        router.push("/admin/login");
      }
    } catch (err) {
      console.error("Failed to fetch events:", err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 5000);
    return () => clearInterval(interval);
  }, [fetchEvents]);

  const handleUpdateStatus = async (id: string, newStatus: "new" | "acknowledged" | "resolved", notes?: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/duress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus, notes }),
      });

      if (res.ok) {
        fetchEvents();
        if (selectedEvent && selectedEvent.id === id) {
          setSelectedEvent((prev) => (prev ? { ...prev, status: newStatus, notes: notes !== undefined ? notes : prev.notes } : null));
        }
      }
    } catch (err) {
      console.error("Update failed:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResendEmail = async (evt: DuressEvent) => {
    setResendingId(evt.id);
    try {
      // Manual trigger for email dispatch
      const res = await fetch("/api/duress/resend-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: evt.id }),
      });
      if (res.ok) {
        fetchEvents();
      }
    } catch (err) {
      console.error("Resend email failed:", err);
    } finally {
      setResendingId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedEvent) return;
    await handleUpdateStatus(selectedEvent.id, selectedEvent.status, noteInput);
    setSelectedEvent(null);
  };

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const filteredEvents = events.filter((e) => {
    const matchesStatus = filterStatus === "all" || e.status === filterStatus;
    const matchesQuery =
      searchQuery === "" ||
      e.ip_address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.session_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.transaction_recipient?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.transaction_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.location?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const countNew = events.filter((e) => e.status === "new").length;
  const countAck = events.filter((e) => e.status === "acknowledged").length;
  const countResolved = events.filter((e) => e.status === "resolved").length;

  const formatTimeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className="min-h-screen bg-[#070a12] text-slate-100 font-sans">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#070a12]/90 backdrop-blur-md px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-rose-600 to-indigo-600 font-black text-white shadow-lg shadow-rose-600/20 font-mono">
              SOC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-wider text-white uppercase font-mono">
                  TRUSTBANK CYBER OPS CENTER
                </h1>
                <span className="rounded bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[10px] font-bold text-rose-400 font-mono">
                  TRANSACTION DURESS FEED
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">Real-Time Coercion Incident Engine & Email Failsafe</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-full bg-slate-900 border border-slate-800 px-3.5 py-1.5 text-xs font-mono text-slate-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Auto-Polling (5s) · {lastRefreshed.toLocaleTimeString()}
            </div>

            <button
              onClick={handleLogout}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-mono font-bold text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              LOGOUT
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-6 py-8">

        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 font-mono">
            <p className="text-xs text-slate-400 uppercase tracking-wider font-bold">TOTAL ALERTS</p>
            <p className="mt-2 text-3xl font-black text-white">{events.length}</p>
          </div>

          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 font-mono relative overflow-hidden">
            <div className="flex justify-between items-center">
              <p className="text-xs text-rose-300 uppercase tracking-wider font-bold font-mono">ACTIVE DURESS</p>
              {countNew > 0 && <span className="animate-ping h-2 w-2 rounded-full bg-rose-500" />}
            </div>
            <p className="mt-2 text-3xl font-black text-rose-400">{countNew}</p>
          </div>

          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 font-mono">
            <p className="text-xs text-amber-300 uppercase tracking-wider font-bold font-mono">ACKNOWLEDGED</p>
            <p className="mt-2 text-3xl font-black text-amber-400">{countAck}</p>
          </div>

          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 font-mono">
            <p className="text-xs text-emerald-300 uppercase tracking-wider font-bold font-mono">RESOLVED</p>
            <p className="mt-2 text-3xl font-black text-emerald-400">{countResolved}</p>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-slate-400">Filter Status:</span>
            {["all", "new", "acknowledged", "resolved"].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`rounded-lg px-3 py-1.5 uppercase font-bold transition ${
                  filterStatus === st
                    ? "bg-slate-700 text-white shadow-sm"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-80">
            <input
              type="text"
              placeholder="Search Recipient, Amount, IP, TX ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-mono text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Events Table Container */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs font-mono text-slate-400">
              Connecting to transaction incident feed...
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-12 text-center font-mono">
              <p className="text-sm font-bold text-slate-300">No Duress Incidents Found</p>
              <p className="mt-1 text-xs text-slate-500">
                Perform a transfer with Duress PIN (8642) in the dashboard to generate a test incident.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Triggered Time</th>
                    <th className="px-6 py-4">Transaction Context (Amount & Payee)</th>
                    <th className="px-6 py-4">IP & Location</th>
                    <th className="px-6 py-4">Email Alert Status</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredEvents.map((evt) => {
                    const isUpdating = updatingId === evt.id;
                    const isResending = resendingId === evt.id;

                    return (
                      <tr key={evt.id} className="hover:bg-slate-800/40 transition">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="font-bold text-slate-200">{formatTimeAgo(evt.triggered_at)}</p>
                          <p className="text-[10px] text-slate-500">{new Date(evt.triggered_at).toLocaleTimeString()}</p>
                        </td>

                        {/* Transaction Context */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <p className="font-black text-rose-400 text-sm">
                              ₹{(evt.transaction_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </p>
                            {evt.severity === "HIGH" && (
                              <span className="rounded-md bg-red-600/90 text-white font-black text-[9px] px-1.5 py-0.5 tracking-wider uppercase animate-pulse shadow-sm">
                                🚨 HIGH RISK
                              </span>
                            )}
                          </div>
                          <p className="text-slate-300 font-semibold text-[11px]">
                            Payee: {evt.transaction_recipient || "Beneficiary"}
                          </p>
                          <code className="text-[10px] text-slate-500">{evt.transaction_id || evt.session_id}</code>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="font-bold text-slate-200">{evt.ip_address}</p>
                          <p className="text-[10px] text-slate-400">{evt.location || "Unknown"}</p>
                        </td>

                        {/* Email Failsafe Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {evt.email_sent ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                              ✓ EMAIL SENT
                            </span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                                ⚠ EMAIL PENDING / DEV
                              </span>
                              <button
                                onClick={() => handleResendEmail(evt)}
                                disabled={isResending}
                                className="text-[10px] text-indigo-400 underline hover:text-indigo-300"
                              >
                                {isResending ? "Sending..." : "Retry Email"}
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider border ${
                              evt.status === "new"
                                ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                                : evt.status === "acknowledged"
                                ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                                : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                            }`}
                          >
                            {evt.status}
                          </span>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                          {evt.status === "new" && (
                            <button
                              onClick={() => handleUpdateStatus(evt.id, "acknowledged")}
                              disabled={isUpdating}
                              className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30 transition disabled:opacity-50"
                            >
                              ACKNOWLEDGE
                            </button>
                          )}

                          {evt.status !== "resolved" && (
                            <button
                              onClick={() => handleUpdateStatus(evt.id, "resolved")}
                              disabled={isUpdating}
                              className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 transition disabled:opacity-50"
                            >
                              RESOLVE
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setSelectedEvent(evt);
                              setNoteInput(evt.notes || "");
                            }}
                            className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-slate-700 transition"
                          >
                            {evt.notes ? "NOTES ✓" : "+ NOTE"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Notes Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl font-mono">
            <h3 className="text-lg font-bold text-white mb-1">Incident Investigation Notes</h3>
            <p className="text-xs text-slate-400 mb-1">Ref Event ID: {selectedEvent.id}</p>
            <p className="text-xs font-bold text-rose-400 mb-4">
              Flagged Transaction: ₹{(selectedEvent.transaction_amount || 0).toLocaleString("en-IN")} → {selectedEvent.transaction_recipient}
            </p>

            <textarea
              rows={4}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Enter incident report notes, law enforcement dispatch details, or security findings..."
              className="w-full rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-white placeholder-slate-600 outline-none focus:border-indigo-500"
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-xl border border-slate-800 px-4 py-2 text-xs font-bold text-slate-400 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNotes}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
