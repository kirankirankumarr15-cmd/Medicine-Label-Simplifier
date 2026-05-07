import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { checkDrugInteractions } from "@/lib/drugApi";
import { callGemini } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { drug1, drug2 } = await req.json();
    if (!drug1 || !drug2) return NextResponse.json({ error: "Two drug names required" }, { status: 400 });

    // Check via RxNorm API
    const rxResult = await checkDrugInteractions(drug1, drug2);

    // Enrich with Gemini AI explanation
    let explanation = rxResult.description;
    const geminiPrompt = `A patient is asking about drug interactions between "${drug1}" and "${drug2}".

RxNorm Interaction Data: ${rxResult.description} (Severity: ${rxResult.severity})

Provide a clear, patient-friendly explanation in 3-4 sentences:
1. What the interaction is
2. What might happen
3. What the patient should do

Keep it simple, empathetic and actionable. No medical jargon.`;

    const geminiExplanation = await callGemini(geminiPrompt, 200);
    if (geminiExplanation) explanation = geminiExplanation;

    return NextResponse.json({
      drug1,
      drug2,
      severity: rxResult.severity,
      explanation,
      source: "rxnorm"
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
