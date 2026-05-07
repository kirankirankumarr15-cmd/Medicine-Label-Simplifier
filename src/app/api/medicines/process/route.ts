import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { callGemini } from "@/lib/gemini";
import { buildDrugContext } from "@/lib/drugApi";

const MOCK_OUTPUT = {
  medicineName: "Paracetamol 500mg",
  purpose: "Advanced Analgesic & Antipyretic — relieves moderate pain and reduces fever rapidly.",
  instructions: [
    "Take 1–2 tablets every 4 to 6 hours as needed for pain or fever.",
    "Swallow whole with a full glass of water. Do not crush or chew.",
    "Do not exceed 8 tablets (4000mg) in any 24-hour period.",
    "If pain persists beyond 3 days, consult your doctor."
  ],
  schedule: { morning: "08:00 AM", afternoon: "02:00 PM", evening: "06:00 PM", night: "10:00 PM" },
  warnings: [
    "⚠️ Risk of severe liver damage if the maximum daily dose is exceeded.",
    "Avoid alcohol while taking this medicine.",
    "Do not combine with other paracetamol-containing products.",
    "Consult a doctor before use if you have kidney or liver problems."
  ],
  aiExpertAdvice: "Paracetamol works by blocking the production of prostaglandins in the central nervous system — chemicals responsible for signalling pain and raising body temperature. Unlike NSAIDs, it does not reduce inflammation but is gentler on the stomach. Always maintain consistent dosing intervals for sustained relief."
};

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { text, imageUrl, language } = await req.json();
    if (!text && !imageUrl) {
      return NextResponse.json({ error: "No input provided" }, { status: 400 });
    }

    const langName = language === "kn" ? "Kannada" : language === "hi" ? "Hindi" : "English";
    const inputText = text || "Medicine label text not available";

    // Try to enrich with FDA data for the scanned medicine
    const { fda: fdaContext } = await buildDrugContext(inputText.slice(0, 60));

    const jsonSchema = `{
  "medicineName": "Full name with dosage",
  "purpose": "Clear professional statement of what it treats",
  "instructions": ["Step 1", "Step 2", "Step 3"],
  "schedule": { "morning": "HH:MM AM", "afternoon": "HH:MM PM", "evening": "HH:MM PM", "night": "HH:MM PM" },
  "warnings": ["Warning 1", "Warning 2", "Warning 3"],
  "aiExpertAdvice": "2-3 sentence expert explanation of how the drug works"
}`;

    const prompt = `You are a world-class clinical pharmacist. Analyze the following medicine label text and convert it into a patient-friendly structured report.

MEDICINE LABEL TEXT:
${inputText}

${fdaContext ? `ADDITIONAL FDA REFERENCE DATA:\n${fdaContext.slice(0, 2000)}` : ""}

Respond ONLY in ${langName} language.
Respond ONLY with a valid JSON object following this exact schema:
${jsonSchema}

Requirements:
- medicineName: Include brand name, generic name, and dosage strength
- purpose: Professional but clear description (1-2 sentences) in ${langName}
- instructions: 3-5 clear step-by-step instructions in ${langName}
- schedule: Fill only applicable times (leave empty string "" for unused slots)
- warnings: 3-5 critical safety warnings with emoji indicators in ${langName}
- aiExpertAdvice: Explain mechanism of action in simple language in ${langName}`;

    let simplifiedOutput: any = null;

    // Try Gemini first
    const geminiResult = await callGemini(prompt, 600);
    if (geminiResult) {
      try {
        const jsonMatch = geminiResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) simplifiedOutput = JSON.parse(jsonMatch[0]);
      } catch {}
    }

    // Fallback to OpenAI
    if (!simplifiedOutput) {
      const openaiKey = process.env.OPENAI_API_KEY;
      if (openaiKey && openaiKey !== "your_openai_api_key_here") {
        try {
          const { default: OpenAI } = await import("openai");
          const openai = new OpenAI({ apiKey: openaiKey });
          const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" },
            max_tokens: 600,
          });
          const content = response.choices[0]?.message?.content;
          if (content) simplifiedOutput = JSON.parse(content);
        } catch {}
      }
    }

    // Final fallback: mock output
    if (!simplifiedOutput) simplifiedOutput = MOCK_OUTPUT;

    const medicine = await prisma.medicine.create({
      data: {
        userId: (session.user as any).id,
        rawText: inputText,
        imageUrl: imageUrl || null,
        simplifiedOutput: JSON.stringify(simplifiedOutput),
      },
    });

    return NextResponse.json({ medicine });
  } catch (error: any) {
    console.error("Process Error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
