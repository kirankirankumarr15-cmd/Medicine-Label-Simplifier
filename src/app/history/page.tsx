"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pill, ArrowRight, Clock, Activity, Camera } from "lucide-react";

interface Medicine {
  id: string;
  simplifiedOutput: string;
  createdAt: string;
}

export default function HistoryPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/medicines")
      .then((r) => r.json())
      .then((d) => setMedicines(d.medicines || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-purple-700 to-indigo-700 text-white px-6 pt-10 pb-14 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <Link href="/" className="inline-flex items-center gap-2 text-purple-100 font-bold mb-6 hover:text-white transition">
          ← Dashboard
        </Link>
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-3 rounded-2xl">
            <Clock className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black">Scan History</h1>
            <p className="text-purple-100 text-sm">{medicines.length} medicine{medicines.length !== 1 ? "s" : ""} scanned</p>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-6 relative z-10">
        {loading ? (
          <div className="bg-white rounded-3xl p-10 flex items-center justify-center shadow-xl border border-slate-100">
            <Activity className="animate-spin w-8 h-8 text-blue-500" />
          </div>
        ) : medicines.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center shadow-xl border border-slate-100">
            <Pill className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h2 className="text-lg font-black text-slate-800 mb-2">No history yet</h2>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Scan your first medicine label to see it here.
            </p>
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-sm shadow-lg hover:bg-blue-700 transition active:scale-95"
            >
              <Camera className="w-4 h-4" /> Scan Now
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {medicines.map((med) => {
              let parsed: any = {};
              try {
                parsed = typeof med.simplifiedOutput === "string"
                  ? JSON.parse(med.simplifiedOutput)
                  : med.simplifiedOutput;
              } catch {}

              const date = new Date(med.createdAt);
              const dateStr = date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });

              return (
                <Link
                  key={med.id}
                  href={`/results/${med.id}`}
                  className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-xl border border-slate-100 hover:shadow-2xl transition group active:scale-95"
                >
                  <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:bg-purple-600 transition-colors">
                    <Pill className="w-6 h-6 text-purple-600 group-hover:text-white transition-colors" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-slate-800 truncate text-base">
                      {parsed.medicineName || "Unknown Medicine"}
                    </h3>
                    <p className="text-slate-400 text-sm truncate">{parsed.purpose || "—"}</p>
                    <p className="text-slate-300 text-xs mt-0.5">{dateStr}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-purple-600 transition-colors flex-shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
