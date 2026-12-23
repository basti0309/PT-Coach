import { describe, expect, it } from "vitest";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "./password";

describe("passwordProblem", () => {
  it("verlangt mindestens 8 Zeichen", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
    expect(passwordProblem("1234567")).toMatch(/mindestens 8/);
    expect(passwordProblem("12345678")).toBeNull();
  });
  it("begrenzt auf 72 Zeichen (bcrypt-Grenze von Supabase)", () => {
    expect(passwordProblem("a".repeat(72))).toBeNull();
    expect(passwordProblem("a".repeat(73))).toMatch(/höchstens 72/);
  });
  it("prüft die Wiederholung, wenn angegeben", () => {
    expect(passwordProblem("geheim123", "geheim124")).toMatch(/nicht überein/);
    expect(passwordProblem("geheim123", "geheim123")).toBeNull();
  });
});
