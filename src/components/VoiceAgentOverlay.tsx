"use client";

import { useState, useEffect, useRef } from "react";
import { Bot, Mic, MicOff, Volume2, X, Loader2, BrainCircuit } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface VoiceAgentProps {
  onClose: () => void;
  medicineName?: string;
  medicineContext?: string;
}

export function VoiceAgentOverlay({ onClose, medicineName, medicineContext }: VoiceAgentProps) {
  const { language, t } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<any>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    return () => stopVoiceAgent();
  }, []);

  const startVoiceAgent = () => {
    setHasStarted(true);
    window.speechSynthesis.cancel();
    setAiResponse("");
    setTranscript("");
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch(e) {}
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };
    
    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech Recognition Error:", event.error);
      setIsListening(false);
    };
    
    recognition.onresult = (event: any) => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      
      const results = event.results;
      const text = results[results.length - 1][0].transcript;
      setTranscript(text);
      
      silenceTimerRef.current = setTimeout(() => {
        recognition.stop();
        processQuery(text);
      }, 2000);

      if (results[results.length - 1].isFinal) {
        clearTimeout(silenceTimerRef.current);
        recognition.stop();
        processQuery(text);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoiceAgent = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    window.speechSynthesis.cancel();
  };

  const processQuery = async (query: string) => {
    if (!query.trim()) return;
    setIsProcessing(true);
    setAiResponse("");

    try {
      const res = await fetch("/api/medicines/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question: query, 
          language,
          medicineName,
          medicineContext
        }),
      });
      
      if (!res.ok) throw new Error("API_ERROR");
      
      const data = await res.json();
      const answer = data.answer || "I'm sorry, I couldn't get an answer.";
      
      setAiResponse(answer);
      speak(answer);
    } catch (error) {
      console.error("Chat API Error:", error);
      setAiResponse("Connection error. Please check your internet and try again.");
      setIsProcessing(false);
    }
  };

  const speak = (text: string) => {
    setIsProcessing(false);
    setIsSpeaking(true);
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    const langTag = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-US";
    utterance.lang = langTag;
    utterance.rate = 1.0;

    // Safety timeout to reset isSpeaking if browser hangs
    const safetyTimeout = setTimeout(() => {
      setIsSpeaking(false);
    }, 15000);

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      clearTimeout(safetyTimeout);
      setIsSpeaking(false);
      setTimeout(startVoiceAgent, 1000);
    };

    utterance.onerror = (e) => {
      console.error("Speech Synthesis Error:", e);
      clearTimeout(safetyTimeout);
      setIsSpeaking(false);
      setTimeout(startVoiceAgent, 1000);
    };

    // Find better voice
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(langTag.split("-")[0]));
    if (voice) utterance.voice = voice;

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-3xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
      <button 
        onClick={onClose}
        className="absolute top-8 right-8 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-all z-50"
      >
        <X className="w-6 h-6" />
      </button>

      {!hasStarted ? (
        <div className="flex flex-col items-center text-center space-y-8 animate-in zoom-in duration-500">
          <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(37,99,235,0.5)]">
            <Mic className="w-10 h-10 text-white" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-white">AI Voice Agent</h2>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Ready to help in 3 languages</p>
          </div>
          <button 
            onClick={startVoiceAgent}
            className="px-10 py-5 bg-white text-blue-600 rounded-full font-black text-xl shadow-2xl hover:scale-105 active:scale-95 transition-all"
          >
            Tap to Start
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center max-w-sm w-full space-y-12">
          {/* Animated AI Core */}
          <div className="relative">
            <div className={`absolute inset-0 bg-blue-500 rounded-full blur-3xl opacity-20 transition-all duration-1000 ${isListening ? "scale-150 animate-pulse" : "scale-100"}`} />
            <div className={`relative w-32 h-32 rounded-full flex items-center justify-center border-4 transition-all duration-500 ${
              isListening ? "border-blue-400 bg-blue-500 shadow-[0_0_60px_rgba(59,130,246,0.8)]" : 
              isSpeaking ? "border-emerald-400 bg-emerald-500 shadow-[0_0_60px_rgba(16,185,129,0.8)]" :
              "border-slate-700 bg-slate-800"
            }`}>
              <div className={`absolute inset-0 rounded-full border-4 border-blue-400/50 ${isListening ? "animate-ping" : "hidden"}`} />
              <div className={`absolute inset-0 rounded-full border-4 border-emerald-400/50 ${isSpeaking ? "animate-pulse" : "hidden"}`} />
              
              {isProcessing ? (
                <Loader2 className="w-12 h-12 text-white animate-spin" />
              ) : isListening ? (
                <Mic className="w-12 h-12 text-white scale-110" />
              ) : isSpeaking ? (
                <Volume2 className="w-12 h-12 text-white" />
              ) : (
                <Volume2 className="w-12 h-12 text-blue-400" />
              )}
            </div>
          </div>

          <div className="space-y-4 w-full">
            <h2 className="text-2xl font-black text-white tracking-tight">
              {isListening ? "Listening to you..." : isProcessing ? "AI is Thinking..." : isSpeaking ? "AI is Speaking..." : "Conversation Mode"}
            </h2>
            <div className="min-h-[100px] flex flex-col gap-4">
              {transcript && (
                <p className="text-blue-300 text-sm font-bold italic bg-white/5 p-4 rounded-2xl border border-white/10">
                  "{transcript}"
                </p>
              )}
              {(aiResponse || isProcessing) && (
                <div className="bg-white rounded-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-4 duration-500 w-full">
                  {isProcessing ? (
                    <div className="flex flex-col items-center gap-3 py-4">
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                      </div>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">AI is Thinking...</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-slate-800 font-bold text-base leading-relaxed">{aiResponse}</p>
                      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-[0.6rem] font-black text-slate-400 uppercase tracking-widest">
                          {language === "kn" ? "ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರ" : language === "hi" ? "हिन्दी में ಉತ್ತರ" : "Answered in English"}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {!isListening && !isProcessing && !isSpeaking && (
            <button 
              onClick={startVoiceAgent}
              className="flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-full font-black text-lg shadow-xl shadow-blue-900/20 hover:scale-105 active:scale-95 transition-all"
            >
              <Mic className="w-6 h-6" /> Talk Again
            </button>
          )}

          {isListening && transcript.length > 3 && (
            <button 
              onClick={() => {
                if (recognitionRef.current) recognitionRef.current.stop();
                processQuery(transcript);
              }}
              className="flex items-center gap-3 px-6 py-3 bg-white/10 text-white rounded-full font-bold text-sm hover:bg-white/20 transition-all border border-white/20 animate-in fade-in zoom-in"
            >
              Send Now
            </button>
          )}

          <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-widest">
            <BrainCircuit className="w-4 h-4" />
            MedSimplify AI Voice Agent
          </div>
        </div>
      )}
    </div>
  );
}
