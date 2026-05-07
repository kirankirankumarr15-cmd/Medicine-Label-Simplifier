// lib/drugApi.ts — Free drug information APIs (no key needed)

// ─── OpenFDA Drug Label Info ───────────────────────────────────────────────────
export async function fetchFdaInfo(medicineName: string): Promise<string> {
  const name = encodeURIComponent(medicineName.split(" ")[0]);
  const queries = [
    `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${name}"&limit=1`,
    `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${name}"&limit=1`,
    `https://api.fda.gov/drug/label.json?search="${name}"&limit=1`,
  ];

  for (const url of queries) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const data = await res.json();
      if (data.results?.[0]) return parseFdaResult(data.results[0]);
    } catch {}
  }
  return "";
}

function parseFdaResult(r: any): string {
  const fields: [string, any][] = [
    ["Warnings", r.warnings?.[0] || r.boxed_warning?.[0]],
    ["Side Effects", r.adverse_reactions?.[0]],
    ["How to Use", r.dosage_and_administration?.[0]],
    ["Drug Interactions", r.drug_interactions?.[0]],
    ["When NOT to Use", r.contraindications?.[0]],
    ["Storage", r.storage_and_handling?.[0]],
    ["What it is", r.description?.[0]],
    ["Overdose", r.overdosage?.[0]],
    ["Pregnancy", r.pregnancy?.[0] || r.teratogenic_effects?.[0]],
    ["Children", r.pediatric_use?.[0]],
    ["Elderly", r.geriatric_use?.[0]],
  ];

  return fields
    .filter(([, v]) => v)
    .map(([k, v]) => `[${k}]: ${String(v).replace(/\n+/g, " ").slice(0, 800)}`)
    .join("\n\n")
    .slice(0, 5000);
}

// ─── RxNorm: Get Standardized Drug ID ─────────────────────────────────────────
export async function getRxCui(medicineName: string): Promise<string> {
  try {
    const name = encodeURIComponent(medicineName.split(" ")[0]);
    const res = await fetch(
      `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${name}&search=2`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return "";
    const data = await res.json();
    return data.idGroup?.rxnormId?.[0] || "";
  } catch {
    return "";
  }
}

// ─── RxNorm: Drug Interaction Check ───────────────────────────────────────────
export async function checkDrugInteractions(drug1: string, drug2: string): Promise<{
  severity: "high" | "moderate" | "low" | "none";
  description: string;
}> {
  try {
    const [cui1, cui2] = await Promise.all([getRxCui(drug1), getRxCui(drug2)]);
    if (!cui1 || !cui2) {
      return { severity: "none", description: "Could not find one or both medicines in the RxNorm database." };
    }

    const res = await fetch(
      `https://rxnav.nlm.nih.gov/REST/interaction/list.json?rxcuis=${cui1}+${cui2}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return { severity: "none", description: "No interaction data found." };

    const data = await res.json();
    const interactions = data.fullInteractionTypeGroup?.[0]?.fullInteractionType || [];

    if (interactions.length === 0) {
      return { severity: "none", description: `No known drug interaction found between ${drug1} and ${drug2} in the NIH database.` };
    }

    const topInteraction = interactions[0]?.interactionPair?.[0];
    const severity = topInteraction?.severity?.toLowerCase() || "moderate";
    const description = topInteraction?.description || "Interaction detected. Consult your doctor.";

    const sev: "high" | "moderate" | "low" = severity.includes("high") ? "high" : severity.includes("low") ? "low" : "moderate";
    return { severity: sev, description };
  } catch {
    return { severity: "none", description: "Interaction check service temporarily unavailable." };
  }
}

// ─── MedlinePlus: Patient-Friendly Drug Info ──────────────────────────────────
export async function fetchMedlinePlusInfo(medicineName: string): Promise<string> {
  try {
    const q = encodeURIComponent(medicineName);
    const res = await fetch(
      `https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&term=${q}&retmax=2`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return "";
    const text = await res.text();
    // Extract snippets from XML response
    const snippets = [...text.matchAll(/<snippet>(.*?)<\/snippet>/gs)]
      .map((m) => m[1].replace(/<[^>]+>/g, "").trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(" | ");
    return snippets.slice(0, 1000);
  } catch {
    return "";
  }
}

// ─── Google Custom Search: Broad web search ────────────────────────────────────
export async function fetchGoogleSearchInfo(medicineName: string): Promise<string> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

  if (!apiKey || !searchEngineId || apiKey === "your_google_search_api_key_here") {
    return "";
  }

  try {
    const q = encodeURIComponent(`${medicineName} medicine instructions side effects`);
    const url = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${q}&num=3`;
    
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return "";
    
    const data = await res.json();
    const results = data.items?.map((item: any) => `${item.title}: ${item.snippet}`).join(" | ") || "";
    return results.slice(0, 1500);
  } catch {
    return "";
  }
}

// ─── Build Full Drug Context ───────────────────────────────────────────────────
export async function buildDrugContext(medicineName: string): Promise<{
  fda: string;
  medline: string;
  google: string;
  rxcui: string;
}> {
  const [fda, medline, google, rxcui] = await Promise.all([
    fetchFdaInfo(medicineName),
    fetchMedlinePlusInfo(medicineName),
    fetchGoogleSearchInfo(medicineName),
    getRxCui(medicineName),
  ]);
  return { fda, medline, google, rxcui };
}

