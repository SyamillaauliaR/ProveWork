import { z } from "zod";

export const profileVisibilitySchema = z.enum(["public", "unlisted", "private"]);
export type ProfileVisibility = z.infer<typeof profileVisibilitySchema>;

export const profileInputSchema = z.object({
  displayName: z.string().trim().min(2, "Nama minimal 2 karakter").max(60, "Nama maksimal 60 karakter"),
  headline: z.string().trim().max(120, "Headline maksimal 120 karakter"),
  bio: z.string().trim().max(1200, "Ringkasan maksimal 1.200 karakter"),
  location: z.string().trim().max(80, "Lokasi maksimal 80 karakter"),
  visibility: profileVisibilitySchema,
  accessCode: z.string().trim().max(64, "Kode akses maksimal 64 karakter").optional(),
  walletAddress: z.string().trim().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "Alamat wallet harus base58, 32–44 karakter").or(z.literal("")),
});
export type ProfileInput = z.infer<typeof profileInputSchema>;

export const publicProfileInputSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Alamat profil tidak valid").max(80),
  accessCode: z.string().trim().max(64).optional(),
});

export const skillInputSchema = z.object({
  name: z.string().trim().min(2, "Keterampilan minimal 2 karakter").max(60, "Keterampilan maksimal 60 karakter"),
});

export interface ProfileSkill {
  id: string;
  name: string;
}

export interface VerifiedProject {
  code: string;
  taskTitle: string;
  level: "Bronze" | "Silver" | "Gold";
  score: number;
  issuedAt: string;
}

export type ReputationBadgeName = "Bronze" | "Silver" | "Gold" | "Platinum";
export interface ReputationBadge {
  name: ReputationBadgeName;
  attestationCount: number;
  averageScore: number;
}

export interface PublicProfile {
  slug: string;
  displayName: string;
  headline: string;
  bio: string;
  location: string;
  visibility: ProfileVisibility;
  avatarUrl: string | null;
  walletAddress: string;
  skills: ProfileSkill[];
  projects: VerifiedProject[];
  badge: ReputationBadge | null;
}

export interface OwnProfile extends PublicProfile {
  id: string;
  updatedAt: string;
  hasAccessCode: boolean;
  avatarPath: string | null;
}

export type PublicProfileResult =
  | { status: "ok"; profile: PublicProfile }
  | { status: "not-found" }
  | { status: "private" | "invalid-code" };
