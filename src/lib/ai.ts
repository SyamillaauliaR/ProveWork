import type { AiResult, RubricItem } from "./types";

/** Simulated rubric-based AI grader. Deterministic, runs locally, no API key. */
export async function simulateAiScore(rubric: RubricItem[], proofText: string, proofUrl: string): Promise<AiResult> {
  await new Promise((r) => setTimeout(r, 1200));
  const text = proofText.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const depth = Math.min(1, words / 120);
  let seed = 0;
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) % 997;
  const breakdown = rubric.map((r, i) => {
    const keys = r.criterion.toLowerCase().split(/\W+/).filter((k) => k.length > 3);
    const hit = keys.length ? keys.filter((k) => text.includes(k)).length / keys.length : 0.5;
    const raw = 45 + depth * 30 + hit * 15 + (proofUrl ? 6 : 0) + ((seed + i * 13) % 9) - 4;
    return { criterion: r.criterion, score: Math.max(0, Math.min(100, Math.round(raw))) };
  });
  const score = Math.round(breakdown.reduce((s, b, i) => s + (b.score * (rubric[i]?.weight ?? 0)) / 100, 0));
  const summary = score >= 85 ? "Bukti sangat lengkap dan relevan dengan rubrik."
    : score >= 70 ? "Bukti baik, beberapa kriteria dapat diperdalam."
    : score >= 55 ? "Bukti cukup, namun detail masih terbatas."
    : "Bukti kurang memadai terhadap rubrik.";
  return { score, breakdown, summary };
}

export async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
