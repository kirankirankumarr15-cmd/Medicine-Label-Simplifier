"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import dynamic from "next/dynamic";

const VoiceAgentOverlay = dynamic(
  () => import("@/components/VoiceAgentOverlay").then((mod) => mod.VoiceAgentOverlay),
  { ssr: false }
);
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Volume2,
  VolumeX,
  BrainCircuit,
  Share2,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Loader2,
  Send,
  X,
  Bot,
  User,
  CheckCheck,
  Bell,
  AlertTriangle as Interaction,
} from "lucide-react";

interface MedicineData {
  medicineName: string;
  purpose: string;
  instructions: string[];
  schedule: Record<string, string>;
  warnings: string[];
  aiExpertAdvice?: string;
}

interface ChatMessage {
  role: "user" | "bot";
  text: string;
  loading?: boolean;
  source?: "fda" | "ai+fda" | "ai" | "mock";
}

const FAQ = [
  { q: "What if I miss a dose?", a: "Take it as soon as you remember. If it's almost time for your next dose, skip the missed dose. Never double-dose." },
  { q: "Can I take this with food?", a: "Most medicines are best taken after a meal to avoid stomach irritation unless your doctor says otherwise." },
  { q: "Are there long-term side effects?", a: "Long-term use should always be monitored by a doctor. High doses over time can impact liver and kidney function." },
];

export default function ResultsPage() {
  const { id } = useParams();
  const { language, t } = useLanguage();
  const [data, setData] = useState<MedicineData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showVoiceAgent, setShowVoiceAgent] = useState(false);

  // Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "bot", text: "👋 Hi! I'm your AI Health Assistant. Ask me anything about this medicine!" },
  ]);
  const [inputText, setInputText] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Voice Agent State
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);

  // Dose tracker
  const [doseStatus, setDoseStatus] = useState<"idle" | "logging" | "done">("idle");
  const [reminderSet, setReminderSet] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchResult = async () => {
      try {
        const res = await fetch(`/api/medicines/${id}`);
        if (!res.ok) throw new Error("Failed to load medicine data.");
        const json = await res.json();
        const raw = json.medicine.simplifiedOutput;
        setData(typeof raw === "string" ? JSON.parse(raw) : raw);
      } catch (err: any) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id]);

  useEffect(() => {
    return () => { if (typeof window !== "undefined") window.speechSynthesis.cancel(); };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (chatOpen) setTimeout(() => inputRef.current?.focus(), 300);
  }, [chatOpen]);

  const handleVoiceToggle = () => {
    if (!data) return;
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }
    
    // Choose the right language tag for speech synthesis
    const langTag = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-US";
    
    const script = [
      `${t.identified}: ${data.medicineName}.`,
      `${t.howToTake}: ${data.instructions.join(". ")}.`,
      data.aiExpertAdvice ? `${t.expertInsight}: ${data.aiExpertAdvice}` : "",
      `${t.safetyWarnings}: ${data.warnings.join(". ")}.`,
    ].filter(Boolean).join(" ");

    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = langTag;
    utterance.rate = 0.85; // Slightly slower for better clarity in regional languages
    utterance.pitch = 1;

    // Find a suitable voice if available
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(langTag.split("-")[0]));
    if (voice) utterance.voice = voice;

    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  };

  const handleShare = async () => {
    if (!data) return;
    const text = `Medicine: ${data.medicineName}\nPurpose: ${data.purpose}\nInstructions: ${data.instructions.join(", ")}`;
    if (navigator.share) {
      await navigator.share({ title: data.medicineName, text, url: window.location.href });
    } else {
      await navigator.clipboard.writeText(text);
      alert("Instructions copied to clipboard!");
    }
  };

  const logDose = async (skipped = false) => {
    if (!id || doseStatus !== "idle") return;
    setDoseStatus("logging");
    try {
      await fetch("/api/medicines/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medicineId: id, skipped }),
      });
      setDoseStatus("done");
    } catch {
      setDoseStatus("idle");
    }
  };

  const setReminder = () => {
    if (!data || !data.schedule) return;
    const times = Object.values(data.schedule).filter(Boolean);
    if (times.length > 0 && "Notification" in window) {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          setReminderSet(true);
          // Immediate confirmation notification
          new Notification("✅ Reminder Set!", {
            body: `You'll be reminded to take ${data.medicineName} at ${times.join(", ")}.`,
            icon: "/favicon.ico",
          });
        } else {
          alert(`Reminder times saved: ${times.join(", ")}. Enable browser notifications for alerts.`);
          setReminderSet(true);
        }
      });
    } else {
      setReminderSet(true);
      alert(`Reminder set for: ${times.join(", ")}`);
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const q = (overrideText || inputText).trim();
    if (!q || chatLoading || !data) return;

    setInputText("");
    setMessages((prev) => [...prev, { role: "user", text: q }, { role: "bot", text: "Searching medical databases…", loading: true }]);
    setChatLoading(true);

    try {
      const res = await fetch("/api/medicines/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          language,
          medicineName: data.medicineName,
          medicineContext: `Purpose: ${data.purpose}. Instructions: ${data.instructions.join(", ")}. Warnings: ${data.warnings.join(", ")}.`,
        }),
      });
      const json = await res.json();
      const answer = json.answer || "Sorry, I couldn't get an answer. Please try again.";
      const source = json.source || "mock";
      setMessages((prev) => prev.map((m, i) => i === prev.length - 1 ? { role: "bot", text: answer, source } : m));
      
      // If user used voice, answer with voice too
      if (overrideText || voiceMode) {
        speakText(answer);
      }
    } catch {
      setMessages((prev) => prev.map((m, i) => i === prev.length - 1 ? { role: "bot", text: "Something went wrong. Please try again." } : m));
    } finally {
      setChatLoading(false);
    }
  };

  const speakText = (text: string) => {
    window.speechSynthesis.cancel();
    const langTag = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-US";
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langTag;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice search is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      sendMessage(transcript);
    };

    recognition.start();
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
          <p className="text-slate-500 font-semibold animate-pulse">Preparing your report…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-screen items-center justify-center p-6 bg-slate-50">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Could not load result</h2>
          <p className="text-slate-500 mb-6 text-sm">{error}</p>
          <Link href="/" className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm">Go Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 text-white px-6 pt-8 pb-14 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between mb-6 relative z-10">
          <Link href="/" className="flex items-center gap-2 text-blue-100 font-semibold hover:text-white transition">
            <ArrowLeft className="w-5 h-5" /> Dashboard
          </Link>
          <div className="flex gap-3">
            <button
              onClick={handleVoiceToggle}
              className={`p-3.5 rounded-2xl shadow-xl transition-all active:scale-90 ${isPlaying ? "bg-red-500 text-white" : "bg-white text-blue-700"}`}
              aria-label={isPlaying ? "Stop voice" : "Play voice"}
            >
              {isPlaying ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </button>
            <button
              onClick={handleShare}
              className="p-3.5 rounded-2xl bg-white/20 border border-white/30 text-white shadow-xl transition-all active:scale-90"
              aria-label="Share"
            >
              <Share2 className="w-6 h-6" />
            </button>
          </div>
        </div>
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-400/20 text-green-300 text-[0.65rem] font-black uppercase tracking-widest rounded-full border border-green-400/30 mb-4">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            {t.identified}
          </span>
          <h1 className="text-3xl font-black leading-tight tracking-tight mb-2">{data.medicineName}</h1>
          <p className="text-blue-100 text-base font-medium leading-snug">{data.purpose}</p>
        </div>
      </div>

      <div className="px-4 -mt-6 space-y-5 relative z-10">
        {/* Dose Tracker */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="px-6 py-5 flex items-center justify-between border-b border-slate-50">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500 p-2 rounded-xl shadow-lg shadow-emerald-100">
                <CheckCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-black text-slate-900 text-base">Dose Tracker</h2>
                <p className="text-slate-400 text-xs">Log your medication intake</p>
              </div>
            </div>
            {doseStatus === "done" && (
              <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-black rounded-full">Logged ✓</span>
            )}
          </div>
          <div className="p-5 grid grid-cols-2 gap-3">
            <button
              onClick={() => logDose(false)}
              disabled={doseStatus !== "idle"}
              className={`py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-95 ${
                doseStatus === "done"
                  ? "bg-emerald-500 text-white"
                  : doseStatus === "logging"
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-emerald-600 text-white shadow-lg shadow-emerald-100 hover:bg-emerald-700"
              }`}
            >
              {doseStatus === "logging" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
              {doseStatus === "done" ? "Dose Logged" : t.markAsTaken}
            </button>
            <button
              onClick={setReminder}
              className={`py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-95 ${
                reminderSet
                  ? "bg-amber-100 text-amber-700"
                  : "bg-amber-500 text-white shadow-lg shadow-amber-100 hover:bg-amber-600"
              }`}
            >
              <Bell className="w-4 h-4" />
              {reminderSet ? "Reminder Set" : t.setReminder}
            </button>
          </div>
        </div>

        {/* AI Health Assistant */}

        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <BrainCircuit className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-black text-white text-base">{t.aiAssistant}</h2>
                <p className="text-indigo-100 text-xs">Powered by MedSimplify AI</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-[0.6rem] text-white/70 font-bold uppercase tracking-widest">Live</span>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Expert Insight */}
            <div className="relative p-5 bg-indigo-50 rounded-2xl border border-indigo-100">
              <span className="absolute -top-3 left-5 px-2.5 py-0.5 bg-indigo-600 text-white text-[0.6rem] font-black rounded-full uppercase tracking-tight">
                {t.expertInsight}
              </span>
              <p className="text-slate-700 text-sm leading-relaxed pt-1">
                {data.aiExpertAdvice || "This medication works by targeting the pain and temperature regulation pathways. Follow the prescribed schedule consistently for best results. Stay hydrated and consult your doctor if symptoms persist."}
              </p>
            </div>

            {/* FAQ */}
            <div className="space-y-2">
              <h3 className="text-[0.65rem] text-slate-400 font-black uppercase tracking-widest px-1">Common Questions</h3>
              {FAQ.map((item, idx) => (
                <div key={idx} className="border border-slate-100 rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-sm font-bold text-slate-800">{item.q}</span>
                    {openFaq === idx
                      ? <ChevronUp className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />}
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 pb-4 bg-slate-50">
                      <p className="text-sm text-slate-600 leading-relaxed border-l-2 border-blue-300 pl-3 italic">{item.a}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Open Chat Button */}
            <button
              onClick={() => setChatOpen(true)}
              className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all hover:opacity-90"
            >
              <MessageSquare className="w-5 h-5" /> {t.askQuestion}
            </button>
          </div>
        </div>

        {/* How to Take */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="px-6 py-5 flex items-center gap-3 border-b border-slate-50">
            <div className="bg-emerald-500 p-2 rounded-xl shadow-lg shadow-emerald-100">
              <CheckCircle className="w-5 h-5 text-white" />
            </div>
            <h2 className="font-black text-slate-900 text-lg">{t.howToTake}</h2>
          </div>
          <ul className="p-6 space-y-5">
            {data.instructions.map((inst, idx) => (
              <li key={idx} className="flex gap-4 items-start group">
                <span className="flex-shrink-0 w-9 h-9 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-base font-black group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-sm">
                  {idx + 1}
                </span>
                <span className="pt-1.5 text-slate-700 font-semibold text-base leading-relaxed">{inst}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Daily Schedule */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="px-6 py-5 flex items-center gap-3 border-b border-slate-50">
            <div className="bg-amber-500 p-2 rounded-xl shadow-lg shadow-amber-100">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <h2 className="font-black text-slate-900 text-lg">{t.dailySchedule}</h2>
          </div>
          <div className="p-6 grid grid-cols-2 gap-3">
            {Object.entries(data.schedule).filter(([, val]) => val).map(([time, val]) => (
              <div key={time} className="text-center p-4 bg-amber-50/50 rounded-2xl border border-amber-100 hover:bg-amber-50 transition-colors">
                <p className="text-[0.6rem] text-amber-500 uppercase tracking-widest font-black mb-1.5">{time}</p>
                <p className="font-black text-slate-800">{String(val)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Safety Warnings */}
        {data.warnings && data.warnings.length > 0 && (
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-5 flex items-center gap-3 border-b border-slate-50">
              <div className="bg-rose-500 p-2 rounded-xl shadow-lg shadow-rose-100">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <h2 className="font-black text-slate-900 text-lg">{t.safetyWarnings}</h2>
            </div>
            <ul className="p-6 space-y-3">
              {data.warnings.map((warn, idx) => (
                <li key={idx} className="flex items-start gap-3 p-4 bg-rose-50/50 rounded-2xl border border-rose-100">
                  <span className="text-rose-500 font-black text-xl leading-none flex-shrink-0">!</span>
                  <span className="font-semibold text-slate-700 text-sm leading-snug">{warn}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* ============ CHAT MODAL ============ */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          {/* Chat Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-5 pt-12 pb-5 flex items-center gap-4">
            <div className="bg-white/20 p-2 rounded-xl">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="font-black text-white text-base">AI Health Assistant</h2>
              <p className="text-indigo-100 text-xs">Ask about {data.medicineName}</p>
            </div>
            <button
              onClick={() => setChatOpen(false)}
              className="p-2 bg-white/20 rounded-xl text-white hover:bg-white/30 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center ${msg.role === "bot" ? "bg-indigo-600" : "bg-blue-500"}`}>
                  {msg.role === "bot" ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-white" />}
                </div>
                <div className="max-w-[80%] flex flex-col gap-1">
                  <div
                    className={`px-4 py-3 rounded-2xl text-sm leading-relaxed font-medium ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-tr-sm"
                        : "bg-white text-slate-700 border border-slate-100 shadow-sm rounded-tl-sm"
                    }`}
                  >
                    {msg.loading ? (
                      <div className="flex gap-2 items-center py-1">
                        <div className="flex gap-1">
                          {[0, 1, 2].map((i) => (
                            <div key={i} className="w-2 h-2 bg-indigo-300 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                          ))}
                        </div>
                        <span className="text-xs text-slate-400 italic">{t.searching}</span>
                      </div>
                    ) : msg.text}
                  </div>
                  {msg.role === "bot" && !msg.loading && msg.source && msg.source !== "mock" && (
                    <div className="flex items-center gap-1 px-2">
                      <span className={`text-[0.6rem] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                        msg.source.includes("fda")
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                          : "bg-blue-50 text-blue-600 border border-blue-100"
                      }`}>
                        {msg.source.includes("fda") ? `✓ ${t.identified} (FDA)` : "✓ AI"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Questions */}
          <div className="px-4 py-2 bg-white border-t border-slate-100">
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {["Side effects?", "Miss a dose?", "With food?", "With alcohol?", "Storage?"].map((q) => (
                <button
                  key={q}
                  onClick={() => { setInputText(q); inputRef.current?.focus(); }}
                  className="flex-shrink-0 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-100 hover:bg-indigo-100 transition whitespace-nowrap"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="p-4 bg-white border-t border-slate-100 flex gap-3 items-end pb-8">
            <div className="flex flex-col gap-3 flex-1">
              {/* Voice Mode Toggle */}
              <button 
                onClick={() => setVoiceMode(!voiceMode)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[0.6rem] font-black uppercase tracking-widest transition-all w-fit ${
                  voiceMode ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "bg-slate-100 text-slate-400"
                }`}
              >
                <Volume2 className="w-3 h-3" />
                Voice Agent {voiceMode ? "ON" : "OFF"}
              </button>
              
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder={isListening ? "Listening..." : "Ask anything about this medicine..."}
                className={`w-full px-4 py-3 rounded-2xl text-sm font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-all ${
                  isListening ? "bg-indigo-50 ring-2 ring-indigo-400 animate-pulse" : "bg-slate-100"
                }`}
                disabled={chatLoading}
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowVoiceAgent(true)}
                disabled={chatLoading}
                className={`p-3.5 rounded-2xl shadow-lg transition-all active:scale-90 ${
                  showVoiceAgent ? "bg-red-500 text-white animate-pulse" : "bg-white text-indigo-600 border border-indigo-100"
                }`}
              >
                {isListening ? <Mic className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                onClick={() => sendMessage()}
                disabled={!inputText.trim() || chatLoading}
                className="p-3.5 bg-indigo-600 text-white rounded-2xl shadow-lg disabled:opacity-40 hover:bg-indigo-700 active:scale-90 transition-all flex-shrink-0"
              >
                {chatLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Voice Agent Overlay */}
      {showVoiceAgent && data && (
        <VoiceAgentOverlay 
          onClose={() => setShowVoiceAgent(false)} 
          medicineName={data.medicineName}
          medicineContext={`Purpose: ${data.purpose}. Instructions: ${data.instructions.join(", ")}. Warnings: ${data.warnings.join(", ")}.`}
        />
      )}
    </div>
  );
}

