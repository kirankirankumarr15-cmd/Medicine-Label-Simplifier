import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { callGemini } from "@/lib/gemini";
import { fetchFdaInfo, fetchMedlinePlusInfo, fetchGoogleSearchInfo } from "@/lib/drugApi";

// ─── Smart local fallback when all APIs fail ──────────────────────────────────
function localFallback(question: string, medicineName: string, fdaInfo: string, language: string): string {
  const q = question.toLowerCase();
  const name = medicineName || "this medicine";
  const isKn = language === "kn";
  const isHi = language === "hi";

  const extract = (section: string) => {
    const m = fdaInfo.match(new RegExp(`\\[${section}\\]:\\s*(.+?)(?=\\[|$)`, "s"));
    return m ? m[1].trim().slice(0, 400) : "";
  };

  if (q.match(/side.?effect|adverse|reaction/)) {
    const s = extract("Side Effects");
    if (s) return isKn ? `📋 FDA ಅಡ್ಡಪರಿಣಾಮಗಳ ಡೇಟಾ:\n\n${s}` : isHi ? `📋 FDA दुष्प्रभाव डेटा:\n\n${s}` : `📋 FDA Side Effects Data:\n\n${s}`;
    return isKn ? `${name} ನ ಸಾಮಾನ್ಯ ಅಡ್ಡಪರಿಣಾಮಗಳಲ್ಲಿ ವಾಕರಿಕೆ ಅಥವಾ ತಲೆತಿರುಗುವಿಕೆ ಸೇರಿರಬಹುದು.` : isHi ? `${name} के सामान्य दुष्प्रभावों में मतली या चक्कर आना शामिल हो सकते हैं।` : `Common side effects of ${name} may include nausea or dizziness.`;
  }
  
  if (q.match(/miss.?dose|forgot/)) {
    return isKn ? `ನೀವು ಡೋಸ್ ಮರೆತಿದ್ದರೆ, ತಕ್ಷಣ ತೆಗೆದುಕೊಳ್ಳಿ. ಮುಂದಿನ ಡೋಸ್ ಸಮಯ ಹತ್ತಿರವಿದ್ದರೆ, ಮರೆತ ಡೋಸ್ ಬಿಟ್ಟುಬಿಡಿ.` : isHi ? `यदि आप खुराक लेना भूल गए हैं, तो याद आते ही इसे लें। यदि अगली खुराक का समय निकट है, तो छूटी हुई खुराक छोड़ दें।` : `If you missed a dose, take it as soon as you remember. If your next dose is soon, skip the missed one.`;
  }

  // ... (keep others as is or translate if needed, but Gemini is active now)
  return isKn ? `${name} ಬಗ್ಗೆ ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ: ದಯವಿಟ್ಟು ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯನ್ನು ಪಾಲಿಸಿ.` : isHi ? `${name} के बारे में आपके प्रश्न के लिए: कृपया अपने डॉक्टर की सलाह का पालन करें।` : `For your question about ${name}: Please follow your doctor's instructions carefully.`;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { question, language, medicineName, medicineContext } = await req.json();
    if (!question?.trim()) {
      return NextResponse.json({ error: "No question provided" }, { status: 400 });
    }

    const langName = language === "kn" ? "Kannada" : language === "hi" ? "Hindi" : "English";

    // Fetch real drug data from FDA + MedlinePlus + Google in parallel
    const [fdaInfo, medlineInfo, googleInfo] = await Promise.all([
      fetchFdaInfo(medicineName || ""),
      fetchMedlinePlusInfo(medicineName || ""),
      fetchGoogleSearchInfo(medicineName || ""),
    ]);

    const hasRealData = !!(fdaInfo || medlineInfo);

    const dataContext = [
      medicineContext ? `## Scanned Medicine Label:\n${medicineContext}` : "",
      fdaInfo ? `## FDA Official Drug Database:\n${fdaInfo}` : "",
      medlineInfo ? `## MedlinePlus Patient Info:\n${medlineInfo}` : "",
      googleInfo ? `## Supplemental Web Info (Google):\n${googleInfo}` : "",
    ].filter(Boolean).join("\n\n---\n\n");

    const contextPrefix = medicineName 
      ? `A patient is asking about their medicine (${medicineName}) in ${langName}.`
      : `A patient is asking a general health/medicine question in ${langName}.`;

    // Try Gemini first (free, no quota issues)
    const geminiPrompt = `You are a professional, friendly pharmacist AI assistant called MedSimplify AI.

${contextPrefix} Use the REAL medical data below to give a clear, accurate answer.

${dataContext || "No specific medicine context provided. Answer based on general medical knowledge."}

Patient's Question: "${question}"

Rules:
- Respond ONLY in ${langName} language.
- Be warm, clear and empathetic
- Answer in 3-5 sentences using simple language (no medical jargon)
- If referring to a specific drug, mention if the data comes from FDA/Google.
- If the question is about a drug not in context, use your internal knowledge but state "According to general medical standards..."
- Always recommend consulting a doctor for serious concerns`;

    let answer = await callGemini(geminiPrompt, 400);
    let source = "gemini+fda";

    // Fallback to OpenAI if Gemini fails
    if (!answer) {
      const openaiKey = process.env.OPENAI_API_KEY;
      if (openaiKey && openaiKey !== "your_openai_api_key_here") {
        try {
          const { default: OpenAI } = await import("openai");
          const openai = new OpenAI({ apiKey: openaiKey });
          const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: geminiPrompt }],
            max_tokens: 300,
            temperature: 0.3,
          });
          answer = response.choices[0]?.message?.content || "";
          source = "openai+fda";
        } catch {}
      }
    }

    // Final fallback: smart local answers
    if (!answer) {
      answer = localFallback(question, medicineName || "this medicine", fdaInfo, language);
      source = hasRealData ? "fda" : "mock";
    }

    return NextResponse.json({ answer, source });
  } catch (error: any) {
    console.error("Chat error:", error);
    return NextResponse.json({ error: "Failed to get answer. Please try again." }, { status: 500 });
  }
}
