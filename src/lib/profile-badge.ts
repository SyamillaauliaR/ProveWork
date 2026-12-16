import type { ReputationBadge, ReputationBadgeName } from "./profile-types";

export interface BadgeAttestation {
  score: number;
  status: string;
}

const thresholds: { name: ReputationBadgeName; count: number; average: number }[] = [
  { name: "Platinum", count: 10, average: 90 },
  { name: "Gold", count: 5, average: 85 },
  { name: "Silver", count: 3, average: 70 },
  { name: "Bronze", count: 1, average: 55 },
];

export function profileBadgeFromSummary(attestationCount: number, averageScore: number): ReputationBadge | null {
  if (attestationCount === 0) return null;
  const roundedAverage = Math.round(averageScore);
  const match = thresholds.find((threshold) => attestationCount >= threshold.count && roundedAverage >= threshold.average);
  if (!match) return null;

  return { name: match.name, attestationCount, averageScore: roundedAverage };
}

export function profileBadgeFor(attestations: BadgeAttestation[]): ReputationBadge | null {
  const valid = attestations.filter((attestation) => attestation.status === "valid");
  const total = valid.reduce((sum, attestation) => sum + attestation.score, 0);
  return profileBadgeFromSummary(valid.length, valid.length > 0 ? total / valid.length : 0);
}

export function badgeTone(name: ReputationBadgeName) {
  return name === "Platinum" || name === "Gold" ? "warning" : name === "Silver" ? "info" : "muted";
}
