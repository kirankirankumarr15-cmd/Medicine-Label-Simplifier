"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import dynamic from "next/dynamic";

const VoiceAgentOverlay = dynamic(
  () => import("@/components/VoiceAgentOverlay").then((mod) => mod.VoiceAgentOverlay),
  { ssr: false }
);
import {
  Camera,
  Clock,
  LogOut,
  Pill,
  ArrowRight,
  Activity,
  ShieldCheck,
  Mic,
  Loader2,
  AlertTriangle,
  Settings,
} from "lucide-react";

interface Medicine {
  id: string;
  simplifiedOutput: string;
  createdAt: string;
}

export default function Home() {
  const { data: session, status } = useSession();
  const { t } = useLanguage();
  const router = useRouter();
  const [recentMeds, setRecentMeds] = useState<Medicine[]>([]);
  const [loadingMeds, setLoadingMeds] = useState(false);
  const [showVoiceAgent, setShowVoiceAgent] = useState(false);

  useEffect(() => {
    if (session) {
      setLoadingMeds(true);
      fetch("/api/medicines")
        .then((r) => r.json())
        .then((d) => setRecentMeds((d.medicines || []).slice(0, 3)))
        .catch(() => {})
        .finally(() => setLoadingMeds(false));
    }
  }, [session]);

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col min-h-screen bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-800 text-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-72 h-72 bg-white/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-indigo-400/20 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />

        <div className="flex-1 flex flex-col items-center justify-center px-8 py-16 text-center relative z-10">
          <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-8 shadow-2xl rotate-3">
            <Pill className="w-12 h-12 text-blue-600" />
          </div>
          <h1 className="text-5xl font-black tracking-tighter mb-3 leading-none">MedSimplify</h1>
          <p className="text-blue-100 text-lg mb-2 font-medium">Medicine Label Simplifier</p>
          <p className="text-blue-200/70 text-sm mb-12 max-w-xs leading-relaxed">
            Scan any medicine label and get simple, clear instructions — in seconds.
          </p>

          <div className="w-full space-y-4">
            <Link
              href="/login"
              className="block w-full py-4 bg-white text-blue-700 rounded-2xl font-black text-base shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transition-all active:scale-95"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="block w-full py-4 bg-white/10 border-2 border-white/40 text-white rounded-2xl font-black text-base hover:bg-white/20 transition-all active:scale-95"
            >
              Create Account
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-4 w-full">
            {[
              { icon: Camera, label: "Scan Label" },
              { icon: ShieldCheck, label: "AI Safety" },
              { icon: Mic, label: "Voice Mode" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-2 p-4 bg-white/10 rounded-2xl border border-white/20">
                <Icon className="w-6 h-6 text-white" />
                <span className="text-[0.65rem] font-bold text-blue-100 uppercase tracking-wide">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <header className="bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 text-white px-6 pt-10 pb-16 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 -left-8 w-40 h-40 bg-blue-300/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex justify-between items-center relative z-10">
          <div>
            <p className="text-blue-200 text-sm font-medium">{t.welcome},</p>
            <h1 className="text-2xl font-black tracking-tight">{session.user?.name || "User"} 👋</h1>
          </div>
          <button
            onClick={() => signOut()}
            className="p-3 bg-white/20 rounded-2xl border border-white/30 hover:bg-white/30 transition active:scale-90"
          >
            <LogOut className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="mt-6 p-4 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-sm relative z-10">
          <p className="text-sm text-blue-50 font-medium">
            💊 Scan any medicine label for instant, simplified instructions with AI.
          </p>
        </div>
      </header>

      <div className="px-4 -mt-8 space-y-5 relative z-10">
        {/* Voice Agent Banner */}
        <button
          onClick={() => setShowVoiceAgent(true)}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 p-6 rounded-3xl shadow-2xl flex items-center justify-between group active:scale-95 transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center animate-pulse">
              <Mic className="w-8 h-8 text-white" />
            </div>
            <div className="text-left">
              <p className="text-white font-black text-lg">AI Voice Mode</p>
              <p className="text-blue-100 text-xs font-bold uppercase tracking-widest">Talk to your Assistant</p>
            </div>
          </div>
          <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white group-hover:bg-white/20 transition">
            <ArrowRight className="w-5 h-5" />
          </div>
        </button>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <Link
            href="/scan"
            className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center gap-4 hover:shadow-2xl hover:-translate-y-0.5 transition-all group active:scale-95"
          >
            <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 transition-colors shadow-lg shadow-blue-100">
              <Camera className="w-8 h-8 text-blue-600 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-slate-800 text-base">{t.scanLabel}</span>
          </Link>

          <Link
            href="/history"
            className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center gap-4 hover:shadow-2xl hover:-translate-y-0.5 transition-all group active:scale-95"
          >
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center group-hover:bg-purple-600 transition-colors shadow-lg shadow-purple-100">
              <Clock className="w-8 h-8 text-purple-600 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-slate-800 text-base">{t.history}</span>
          </Link>

          <Link
            href="/interactions"
            className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center gap-4 hover:shadow-2xl hover:-translate-y-0.5 transition-all group active:scale-95"
          >
            <div className="w-16 h-16 bg-rose-100 rounded-2xl flex items-center justify-center group-hover:bg-rose-600 transition-colors shadow-lg shadow-rose-100">
              <AlertTriangle className="w-8 h-8 text-rose-600 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-slate-800 text-base">{t.drugCheck}</span>
          </Link>

          <Link
            href="/profile"
            className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center gap-4 hover:shadow-2xl hover:-translate-y-0.5 transition-all group active:scale-95"
          >
            <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center group-hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-100">
              <Settings className="w-8 h-8 text-emerald-600 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-slate-800 text-base">{t.profile}</span>
          </Link>
        </div>

        {/* Stats Banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-5 text-white shadow-xl">
          <div className="flex items-center gap-3 mb-3">
            <ShieldCheck className="w-6 h-6" />
            <span className="font-black text-base">Your Health Summary</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/10 rounded-2xl p-3 text-center">
              <p className="text-2xl font-black">{recentMeds.length}</p>
              <p className="text-indigo-100 text-xs font-bold uppercase tracking-wide">Labels Scanned</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3 text-center">
              <p className="text-2xl font-black">AI</p>
              <p className="text-indigo-100 text-xs font-bold uppercase tracking-wide">Powered Analysis</p>
            </div>
          </div>
        </div>

        {/* Recent Scans */}
        <div>
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-lg font-black text-slate-900">{t.recentScans}</h2>
            <Link href="/history" className="text-sm font-bold text-blue-600 hover:text-blue-700">
              {t.viewAll}
            </Link>
          </div>

          {loadingMeds ? (
            <div className="bg-white rounded-3xl p-8 flex items-center justify-center shadow-xl border border-slate-100">
              <Activity className="animate-spin w-6 h-6 text-blue-500" />
            </div>
          ) : recentMeds.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center shadow-xl border border-slate-100">
              <Pill className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="font-bold text-slate-700 mb-1">No scans yet</p>
              <p className="text-slate-400 text-sm mb-5">
                Scan your first medicine label to get started.
              </p>
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-lg"
              >
                <Camera className="w-4 h-4" /> Scan Now
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentMeds.map((med) => {
                let parsed: any = {};
                try {
                  parsed = typeof med.simplifiedOutput === "string"
                    ? JSON.parse(med.simplifiedOutput)
                    : med.simplifiedOutput;
                } catch {}
                return (
                  <Link
                    key={med.id}
                    href={`/results/${med.id}`}
                    className="flex items-center gap-4 bg-white p-4 rounded-3xl shadow-xl border border-slate-100 hover:shadow-2xl transition group active:scale-95"
                  >
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:bg-blue-600 transition-colors">
                      <Pill className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-800 truncate">
                        {parsed.medicineName || "Unknown Medicine"}
                      </h3>
                      <p className="text-slate-400 text-sm truncate">{parsed.purpose || "—"}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-blue-600 transition-colors flex-shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
      
      {showVoiceAgent && <VoiceAgentOverlay onClose={() => setShowVoiceAgent(false)} />}
    </div>
  );
}
