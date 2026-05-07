"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft, User, Mail, Shield, LogOut, Bell, Globe, ChevronRight, Activity, Pill } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";

export default function ProfilePage() {
  const { data: session } = useSession();
  const { language, setLanguage, t } = useLanguage();
  const [scanCount, setScanCount] = useState(0);

  useEffect(() => {
    fetch("/api/medicines")
      .then((r) => r.json())
      .then((d) => setScanCount(d.medicines?.length || 0))
      .catch(() => {});
  }, []);

  const stats = [
    { label: "Total Scans", value: scanCount, icon: Pill, color: "bg-blue-100 text-blue-600" },
    { label: "AI Chats", value: "∞", icon: Activity, color: "bg-purple-100 text-purple-600" },
  ];

  const menuItems = [
    { icon: Bell, label: "Notifications", sub: "Manage dose reminders", href: "#" },
    { icon: Globe, label: "Language", sub: "English (Default)", href: "#" },
    { icon: Shield, label: "Privacy & Data", sub: "Manage your health data", href: "#" },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white px-6 pt-10 pb-20 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <Link href="/" className="inline-flex items-center gap-2 text-emerald-100 font-bold mb-6 hover:text-white transition">
          <ArrowLeft className="w-5 h-5" /> Dashboard
        </Link>

        <div className="flex items-center gap-5">
          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center border-2 border-white/30 text-4xl">
            {session?.user?.name?.charAt(0)?.toUpperCase() || "?"}
          </div>
          <div>
            <h1 className="text-2xl font-black">{session?.user?.name || "User"}</h1>
            <p className="text-emerald-100 text-sm mt-0.5">{session?.user?.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-white/20 text-white text-[0.65rem] font-black uppercase tracking-widest rounded-full border border-white/30">
              Patient Account
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-8 space-y-5 relative z-10">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-3xl shadow-xl border border-slate-100 p-5">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${color} mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-3xl font-black text-slate-900">{value}</p>
              <p className="text-slate-400 text-sm font-bold">{label}</p>
            </div>
          ))}
        </div>

        {/* Account Info */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-50">
            <h2 className="font-black text-slate-800">Account Details</h2>
          </div>
          <div className="divide-y divide-slate-50">
            <div className="px-6 py-4 flex items-center gap-4">
              <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                <User className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Full Name</p>
                <p className="font-bold text-slate-800">{session?.user?.name || "—"}</p>
              </div>
            </div>
            <div className="px-6 py-4 flex items-center gap-4">
              <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center">
                <Mail className="w-4 h-4 text-purple-600" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Email</p>
                <p className="font-bold text-slate-800">{session?.user?.email || "—"}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Menu */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-50">
            <h2 className="font-black text-slate-800">{t.language}</h2>
          </div>
          <div className="p-4 grid grid-cols-3 gap-2">
            {[
              { id: "en", label: "English", native: "English" },
              { id: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
              { id: "hi", label: "Hindi", native: "हिन्दी" },
            ].map((lang) => (
              <button
                key={lang.id}
                onClick={() => setLanguage(lang.id as any)}
                className={`flex flex-col items-center justify-center py-4 rounded-2xl border-2 transition-all ${
                  language === lang.id
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-slate-100 bg-slate-50 text-slate-500 grayscale"
                }`}
              >
                <span className="text-sm font-black">{lang.native}</span>
                <span className="text-[0.6rem] font-bold uppercase tracking-widest">{lang.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Settings Menu */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-50">
            <h2 className="font-black text-slate-800">Settings</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {menuItems.map(({ icon: Icon, label, sub, href }) => (
              <Link key={label} href={href} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50 transition group">
                <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
                  <Icon className="w-4 h-4 text-slate-600 group-hover:text-emerald-600 transition-colors" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-slate-800">{label}</p>
                  <p className="text-xs text-slate-400">{sub}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </Link>
            ))}
          </div>
        </div>

        {/* API Status Card */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl shadow-xl p-6 text-white">
          <h3 className="font-black mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" /> Data Sources Active
          </h3>
          <div className="space-y-3">
            {[
              { name: "OpenFDA Drug Database", status: "Active", color: "bg-emerald-400" },
              { name: "NIH RxNorm (Interactions)", status: "Active", color: "bg-emerald-400" },
              { name: "MedlinePlus Patient Info", status: "Active", color: "bg-emerald-400" },
              { name: "Google Gemini AI", status: "Configure key", color: "bg-amber-400" },
            ].map(({ name, status, color }) => (
              <div key={name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${color}`} />
                  <span className="text-sm text-slate-300 font-medium">{name}</span>
                </div>
                <span className="text-xs text-slate-400 font-bold">{status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sign Out */}
        <button
          onClick={() => signOut()}
          className="w-full py-4 bg-white border-2 border-red-100 text-red-500 rounded-3xl font-black flex items-center justify-center gap-3 shadow-xl hover:bg-red-50 active:scale-95 transition-all"
        >
          <LogOut className="w-5 h-5" /> Sign Out
        </button>
      </div>
    </div>
  );
}
