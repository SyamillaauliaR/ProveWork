import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildProfileCv } from "@/lib/profile-pdf.server";
import type { PublicProfile } from "@/lib/profile-types";

const profile: PublicProfile = {
  slug: "rina-pratama",
  displayName: "Rina Pratama",
  headline: "Desainer UI untuk UMKM",
  bio: "Desainer yang berfokus pada aksesibilitas dan pengalaman pengguna yang jelas.",
  location: "Jakarta, Indonesia",
  visibility: "public",
  avatarUrl: null,
  walletAddress: "TaLent9Demo22222222222222222222222222222222",
  skills: [{ id: "skill-1", name: "Desain UI" }],
  projects: [{ code: "PW-7K2Q9X", taskTitle: "Redesain halaman login", level: "Gold", score: 88, issuedAt: "2026-12-01T00:00:00Z" }],
  badge: { name: "Bronze", attestationCount: 1, averageScore: 88 },
};

describe("ATS-friendly profile CV", () => {
  it("creates a readable PDF document with real page content", async () => {
    const bytes = await buildProfileCv(profile, "https://provework.lovable.app/p/rina-pratama");
    expect(bytes.byteLength).toBeGreaterThan(1000);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const document = await PDFDocument.load(bytes);
    expect(document.getPageCount()).toBe(1);
    expect(document.getTitle()).toContain("Rina Pratama");
  });
});
