"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, AlertTriangle, CheckCircle, AlertCircle, Loader2, Pill } from "lucide-react";

interface Result {
  drug1: string;
  drug2: string;
  severity: "high" | "moderate" | "low" | "none";
  explanation: string;
  source: string;
}

const severityConfig = {
  high: { color: "text-red-600", bg: "bg-red-50", border: "border-red-200", icon: AlertTriangle, label: "High Risk Interaction", badge: "bg-red-100 text-red-700" },
  moderate: { color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", icon: AlertCircle, label: "Moderate Interaction", badge: "bg-amber-100 text-amber-700" },
  low: { color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200", icon: AlertCircle, label: "Minor Interaction", badge: "bg-blue-100 text-blue-700" },
  none: { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", icon: CheckCircle, label: "No Known Interaction", badge: "bg-emerald-100 text-emerald-700" },
};

export default function InteractionsPage() {
  const [drug1, setDrug1] = useState("");
  const [drug2, setDrug2] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    if (!drug1.trim() || !drug2.trim()) {
      setError("Please enter both medicine names.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/drug-interaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drug1: drug1.trim(), drug2: drug2.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check failed");
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const cfg = result ? severityConfig[result.severity] : null;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-rose-600 to-orange-600 text-white px-6 pt-10 pb-14 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <Link href="/" className="inline-flex items-center gap-2 text-rose-100 font-bold mb-6 hover:text-white transition">
          <ArrowLeft className="w-5 h-5" /> Dashboard
        </Link>
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-3 rounded-2xl">
            <AlertTriangle className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black">Drug Interaction</h1>
            <p className="text-rose-100 text-sm">Powered by NIH RxNorm Database</p>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-6 space-y-5 relative z-10">
        {/* Input Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 space-y-4">
          <h2 className="font-black text-slate-800 text-base">Check Two Medicines</h2>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">First Medicine</label>
              <div className="relative">
                <Pill className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={drug1}
                  onChange={(e) => setDrug1(e.target.value)}
                  placeholder="e.g. Paracetamol"
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-800 font-semibold text-base focus:outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-50 transition"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-100" />
              <span className="text-xs font-black text-slate-300 uppercase tracking-widest">+ with</span>
              <div className="flex-1 h-px bg-slate-100" />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Second Medicine</label>
              <div className="relative">
                <Pill className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={drug2}
                  onChange={(e) => setDrug2(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && check()}
                  placeholder="e.g. Aspirin"
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-800 font-semibold text-base focus:outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-50 transition"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 rounded-xl text-red-600 text-sm font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}

          <button
            onClick={check}
            disabled={loading}
            className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-base shadow-xl shadow-rose-200 hover:bg-rose-700 active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
            {loading ? "Checking NIH Database…" : "Check Interaction"}
          </button>
        </div>

        {/* Result Card */}
        {result && cfg && (
          <div className={`bg-white rounded-3xl shadow-xl border ${cfg.border} overflow-hidden`}>
            <div className={`${cfg.bg} px-6 py-5 flex items-center gap-4`}>
              <div className={`p-2.5 rounded-2xl ${cfg.badge}`}>
                <cfg.icon className={`w-6 h-6 ${cfg.color}`} />
              </div>
              <div>
                <span className={`text-[0.65rem] font-black uppercase tracking-widest ${cfg.color}`}>
                  {cfg.label}
                </span>
                <h2 className="font-black text-slate-900 text-lg mt-0.5">
                  {result.drug1} + {result.drug2}
                </h2>
              </div>
              <span className={`ml-auto px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider ${cfg.badge}`}>
                {result.severity === "none" ? "Safe" : result.severity}
              </span>
            </div>

            <div className="p-6">
              <div className="relative p-5 bg-slate-50 rounded-2xl border border-slate-100 mb-5">
                <span className="absolute -top-3 left-5 px-2.5 py-0.5 bg-slate-700 text-white text-[0.6rem] font-black rounded-full uppercase">
                  AI + NIH Analysis
                </span>
                <p className="text-slate-700 text-sm leading-relaxed font-medium pt-1">{result.explanation}</p>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <p className="text-xs text-amber-700 font-bold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  This tool uses the NIH RxNorm drug database. Always consult your doctor or pharmacist before combining medicines.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Common Combinations */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6">
          <h3 className="font-black text-slate-800 mb-4">⚡ Quick Check</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Paracetamol", "Aspirin"],
              ["Ibuprofen", "Warfarin"],
              ["Metformin", "Alcohol"],
              ["Amoxicillin", "Warfarin"],
            ].map(([d1, d2]) => (
              <button
                key={`${d1}+${d2}`}
                onClick={() => { setDrug1(d1); setDrug2(d2); }}
                className="p-3 text-left bg-slate-50 rounded-2xl border border-slate-100 hover:border-rose-200 hover:bg-rose-50 transition"
              >
                <p className="text-xs font-black text-slate-700">{d1}</p>
                <p className="text-[0.6rem] text-slate-400 font-bold">+ {d2}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
