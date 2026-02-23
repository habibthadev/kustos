import { describe, it, expect } from "vitest";
import { validateRules } from "../src/validator.js";

describe("validateRules", () => {
  it("accepts a valid ruleset", () => {
    const result = validateRules([
      {
        id: "RULE-001",
        description: "No guaranteed returns",
        type: "keyword",
        pattern: "guaranteed returns",
        severity: "high",
      },
    ]);
    expect(result.ok).toBe(true);
  });

  it("rejects non-array input", () => {
    const result = validateRules({ id: "RULE-001" });
    expect(result.ok).toBe(false);
  });

  it("rejects an empty array", () => {
    const result = validateRules([]);
    expect(result.ok).toBe(false);
  });

  it("rejects a rule missing required fields", () => {
    const result = validateRules([{ id: "RULE-001" }]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it("rejects invalid severity", () => {
    const result = validateRules([
      {
        id: "RULE-001",
        description: "Test",
        type: "keyword",
        pattern: "test",
        severity: "critical",
      },
    ]);
    expect(result.ok).toBe(false);
  });

  it("rejects invalid regex pattern", () => {
    const result = validateRules([
      {
        id: "RULE-001",
        description: "Test",
        type: "regex",
        pattern: "[unclosed",
        severity: "high",
      },
    ]);
    expect(result.ok).toBe(false);
  });

  it("rejects duplicate rule IDs", () => {
    const result = validateRules([
      {
        id: "RULE-001",
        description: "A",
        type: "keyword",
        pattern: "foo",
        severity: "high",
      },
      {
        id: "RULE-001",
        description: "B",
        type: "keyword",
        pattern: "bar",
        severity: "low",
      },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]).toMatch(/duplicate/i);
    }
  });

  it("rejects invalid type value", () => {
    const result = validateRules([
      {
        id: "RULE-001",
        description: "Test",
        type: "contains",
        pattern: "foo",
        severity: "low",
      },
    ]);
    expect(result.ok).toBe(false);
  });
});
