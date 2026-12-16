import type { ProfileVisibility } from "./profile-types";

export function canOpenProfile(visibility: ProfileVisibility, accessCodeMatches: boolean) {
  return visibility !== "private" || accessCodeMatches;
}

export function privateProfileNeedsNewCode(visibility: ProfileVisibility, hasAccessCode: boolean, newAccessCode: string) {
  return visibility === "private" && !hasAccessCode && newAccessCode.trim().length === 0;
}

export function validateNewAccessCode(accessCode: string) {
  const trimmed = accessCode.trim();
  if (!trimmed) return null;
  if (trimmed.length < 6) return "Kode akses minimal 6 karakter.";
  return null;
}
