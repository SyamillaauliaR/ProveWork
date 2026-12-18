import { describe, expect, it } from "vitest";
import { profileBadgeFor } from "@/lib/profile-badge";

const valid = (score: number, count: number) => Array.from({ length: count }, () => ({ score, status: "valid" }));

describe("Profile reputation badges", () => {
  it("awards Bronze with at least 1 valid attestation and average 55", () => {
    expect(profileBadgeFor(valid(55, 1))?.name).toBe("Bronze");
    expect(profileBadgeFor(valid(54, 1))).toBeNull();
  });

  it("awards Silver with at least 3 valid attestations and average 70", () => {
    expect(profileBadgeFor(valid(70, 3))?.name).toBe("Silver");
    expect(profileBadgeFor(valid(90, 2))?.name).toBe("Bronze");
  });

  it("awards Gold with at least 5 valid attestations and average 85", () => {
    expect(profileBadgeFor(valid(85, 5))?.name).toBe("Gold");
    expect(profileBadgeFor(valid(84, 5))?.name).toBe("Silver");
    expect(profileBadgeFor(valid(84.9, 5))?.name).toBe("Silver");
  });

  it("awards Platinum with at least 10 valid attestations and average 90", () => {
    expect(profileBadgeFor(valid(90, 10))?.name).toBe("Platinum");
    expect(profileBadgeFor(valid(89, 10))?.name).toBe("Gold");
  });

  it("excludes revoked attestations from count and average", () => {
    const attestations = [
      ...valid(90, 2),
      { score: 100, status: "revoked" },
      { score: 100, status: "revoked" },
      { score: 100, status: "revoked" },
    ];
    const badge = profileBadgeFor(attestations);
    expect(badge?.name).toBe("Bronze");
    expect(badge?.attestationCount).toBe(2);
    expect(badge?.averageScore).toBe(90);
    expect(profileBadgeFor([{ score: 100, status: "revoked" }])).toBeNull();
  });
});
