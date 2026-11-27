import { z } from "zod";

export type Role = "talent" | "employer" | "verifier";
export type Level = "Bronze" | "Silver" | "Gold";
export type SubmissionStatus = "submitted" | "scored" | "approved" | "rejected";

export interface RubricItem { criterion: string; weight: number }
export interface Task {
  id: string; title: string; description: string; rubric: RubricItem[];
  employer: string; status: "open" | "closed"; createdAt: string;
}
export interface AiResult { score: number; breakdown: { criterion: string; score: number }[]; summary: string }
export interface Submission {
  id: string; taskId: string; talent: string;
  /** private — never leaves the app, never on-chain */
  talentName: string; proofText: string; proofUrl: string;
  status: SubmissionStatus; ai?: AiResult; createdAt: string;
}
export interface Attestation {
  code: string; submissionId: string; talent: string; taskTitle: string;
  level: Level; hash: string; status: "valid" | "revoked"; timestamp: string; txSig: string;
}
export interface AuditEvent { id: string; at: string; actor: string; action: string; target: string; detail: string }

export const taskSchema = z.object({
  title: z.string().trim().min(5, "Judul minimal 5 karakter").max(80),
  description: z.string().trim().min(20, "Deskripsi minimal 20 karakter").max(600),
  rubric: z.array(z.object({
    criterion: z.string().trim().min(3, "Kriteria minimal 3 karakter").max(60),
    weight: z.number().int().min(1).max(100),
  })).min(1, "Minimal 1 kriteria").max(6)
    .refine((r) => r.reduce((s, i) => s + i.weight, 0) === 100, "Total bobot rubrik harus 100"),
});

export const proofSchema = z.object({
  talentName: z.string().trim().min(2, "Nama minimal 2 karakter").max(60),
  proofText: z.string().trim().min(30, "Deskripsi bukti minimal 30 karakter").max(2000),
  proofUrl: z.string().trim().url("URL tidak valid").or(z.literal("")),
});

export const attestSchema = z.object({
  submissionId: z.string().min(1),
  talent: z.string().min(32).max(44),
  taskId: z.string().min(1),
  score: z.number().min(0).max(100),
  level: z.enum(["Bronze", "Silver", "Gold"]),
  proofDigest: z.string().regex(/^[0-9a-f]{64}$/),
});

export function levelFor(score: number): Level | null {
  if (score >= 85) return "Gold";
  if (score >= 70) return "Silver";
  if (score >= 55) return "Bronze";
  return null;
}
