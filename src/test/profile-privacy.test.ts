import { describe, expect, it } from "vitest";
import { canOpenProfile, privateProfileNeedsNewCode, validateNewAccessCode } from "@/lib/profile-privacy";

describe("Profile privacy rules", () => {
  it("opens public and unlisted profiles without a code", () => {
    expect(canOpenProfile("public", false)).toBe(true);
    expect(canOpenProfile("unlisted", false)).toBe(true);
  });

  it("opens a private profile only when the access code matches", () => {
    expect(canOpenProfile("private", false)).toBe(false);
    expect(canOpenProfile("private", true)).toBe(true);
  });

  it("requires an initial access code for private profiles", () => {
    expect(privateProfileNeedsNewCode("private", false, "")).toBe(true);
    expect(privateProfileNeedsNewCode("private", true, "")).toBe(false);
    expect(privateProfileNeedsNewCode("public", false, "")).toBe(false);
  });

  it("accepts a new code only when it has at least six characters", () => {
    expect(validateNewAccessCode("12345")).toBeTruthy();
    expect(validateNewAccessCode("123456")).toBeNull();
    expect(validateNewAccessCode("")).toBeNull();
  });
});
