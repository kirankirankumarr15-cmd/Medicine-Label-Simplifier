"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  FileText,
  ArrowLeft,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Loader2,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import Tesseract from "tesseract.js";
import { useLanguage } from "@/components/LanguageProvider";

type Step = "input" | "review" | "processing";

export default function ScanPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [step, setStep] = useState<Step>("input");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setError(null);
    setOcrProgress(0);
    setExtractedText("");
    setStep("input");
  };

  const runOcr = async () => {
    if (!file) return;
    setOcrRunning(true);
    setError(null);
    setOcrProgress(0);
    try {
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      const text = result.data.text.trim();
      if (!text) throw new Error("No text found in image. Try a clearer photo.");
      setExtractedText(text);
      setStep("review");
    } catch (err: any) {
      setError(err.message || "OCR failed. Please try again or type manually.");
    } finally {
      setOcrRunning(false);
    }
  };

  const skipToManual = () => {
    setExtractedText("");
    setStep("review");
    setFile(null);
    setPreviewUrl(null);
  };

  const simplify = async () => {
    if (!extractedText.trim()) {
      setError("Please enter some medicine text before simplifying.");
      return;
    }
    setStep("processing");
    setError(null);
    try {
      const res = await fetch("/api/medicines/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: extractedText, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Processing failed.");
      router.push(`/results/${data.medicine.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to process. Please try again.");
      setStep("review");
    }
  };

  const reset = () => {
    setStep("input");
    setFile(null);
    setPreviewUrl(null);
    setExtractedText("");
    setError(null);
    setOcrProgress(0);
    setOcrRunning(false);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <Link href="/" className="flex items-center gap-2 text-slate-600 font-semibold hover:text-blue-600 transition">
          <ArrowLeft className="w-5 h-5" />
          <span className="hidden sm:inline">Dashboard</span>
        </Link>
        <h1 className="text-base font-black text-slate-900">Scan Label</h1>
        <button onClick={reset} className="p-2 text-slate-400 hover:text-slate-700 transition" title="Reset">
          <RefreshCw className="w-5 h-5" />
        </button>
      </header>

      <div className="p-5 space-y-5">
        {/* Error Banner */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Step: Input */}
        {step === "input" && (
          <div className="space-y-5">
            {/* Progress Indicator */}
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-blue-500 rounded-full" />
              <div className="flex-1 h-1.5 bg-slate-200 rounded-full" />
              <div className="flex-1 h-1.5 bg-slate-200 rounded-full" />
              <span className="text-xs text-slate-400 font-bold ml-1">Step 1/3</span>
            </div>

            {/* Camera Card */}
            <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
              <div className="p-6 text-center">
                <div
                  className="relative w-full max-w-xs mx-auto aspect-square border-2 border-dashed border-slate-200 rounded-3xl flex items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-all group mb-6"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Label preview"
                      className="w-full h-full object-cover rounded-3xl"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-4 pointer-events-none">
                      <div className="w-20 h-20 bg-blue-100 rounded-2xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                        <Camera className="w-10 h-10 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-black text-slate-800 text-lg">Tap to Take Photo</p>
                        <p className="text-slate-400 text-sm">or upload from gallery</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* OCR Button */}
                {file && !ocrRunning && (
                  <button
                    onClick={runOcr}
                    className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all"
                  >
                    Extract Text from Photo
                  </button>
                )}

                {/* OCR Progress */}
                {ocrRunning && (
                  <div className="space-y-4">
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${ocrProgress}%` }}
                      />
                    </div>
                    <p className="text-sm text-blue-600 font-bold flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Scanning image… {ocrProgress}%
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Manual Entry Shortcut */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-slate-400 text-sm font-semibold">OR</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <button
              onClick={skipToManual}
              className="w-full py-4 bg-white border-2 border-slate-200 text-slate-700 rounded-2xl font-black text-base hover:border-blue-400 hover:text-blue-600 transition-all flex items-center justify-center gap-3 shadow-sm"
            >
              <FileText className="w-5 h-5" />
              Type or Paste Text Manually
            </button>
          </div>
        )}

        {/* Step: Review */}
        {step === "review" && (
          <div className="space-y-5">
            {/* Progress */}
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-blue-500 rounded-full" />
              <div className="flex-1 h-1.5 bg-blue-500 rounded-full" />
              <div className="flex-1 h-1.5 bg-slate-200 rounded-full" />
              <span className="text-xs text-slate-400 font-bold ml-1">Step 2/3</span>
            </div>

            <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-emerald-100 p-2 rounded-xl">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h2 className="font-black text-slate-900">Review & Edit Text</h2>
                  <p className="text-slate-400 text-xs">Fix any errors before AI processing</p>
                </div>
              </div>

              <textarea
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                placeholder="Paste or type medicine label text here…&#10;&#10;Example: Take 1 tablet twice daily after meals. Avoid alcohol. Store below 25°C."
                className="w-full min-h-[200px] bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 text-slate-800 text-base leading-relaxed resize-none focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all placeholder-slate-300"
              />

              <div className="flex items-center justify-between mt-3">
                <button
                  onClick={() => setStep("input")}
                  className="flex items-center gap-2 text-slate-400 hover:text-slate-600 text-sm font-semibold transition"
                >
                  <RotateCcw className="w-4 h-4" /> Re-scan
                </button>
                <span className="text-xs text-slate-300">{extractedText.length} chars</span>
              </div>
            </div>

            <button
              onClick={simplify}
              disabled={!extractedText.trim()}
              className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-base shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              <Sparkles className="w-5 h-5" />
              Simplify with AI
            </button>
          </div>
        )}

        {/* Step: Processing */}
        {step === "processing" && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
            <div className="relative">
              <div className="w-24 h-24 border-4 border-blue-100 rounded-full" />
              <div className="absolute inset-0 w-24 h-24 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-blue-600" />
              </div>
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-slate-900 mb-2">AI is Working…</h2>
              <p className="text-slate-400 text-sm animate-pulse">Simplifying your medicine label</p>
            </div>
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
