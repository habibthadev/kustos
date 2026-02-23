import { describe, it, expect } from "vitest";
import { evaluate } from "../src/engine.js";
import type { Rule, Segment } from "../src/types.js";

const makeSegment = (text: string, index = 0): Segment => ({
  index,
  start: "00:00:01.000",
  end: "00:00:05.000",
  text,
});

const rules: Rule[] = [
  {
    id: "RULE-001",
    description: "No guaranteed returns",
    type: "keyword",
    pattern: "guaranteed returns",
    severity: "high",
  },
  {
    id: "RULE-002",
    description: "No percentage promises",
    type: "regex",
    pattern: "\\d+%\\s+(return|profit|gain)",
    severity: "high",
  },
  {
    id: "RULE-003",
    description: "No risk denial",
    type: "keyword",
    pattern: "no risk",
    severity: "medium",
  },
];

describe("evaluate", () => {
  it("returns no violations for clean segments", () => {
    const segments = [makeSegment("This is a standard advisory conversation.")];
    expect(evaluate(segments, rules)).toHaveLength(0);
  });

  it("catches keyword violations", () => {
    const segments = [makeSegment("We offer guaranteed returns on all plans.")];
    const violations = evaluate(segments, rules);
    expect(violations).toHaveLength(1);
    expect(violations[0].ruleId).toBe("RULE-001");
    expect(violations[0].severity).toBe("high");
  });

  it("catches regex violations", () => {
    const segments = [makeSegment("You can expect 20% return by next quarter.")];
    const violations = evaluate(segments, rules);
    expect(violations).toHaveLength(1);
    expect(violations[0].ruleId).toBe("RULE-002");
  });

  it("catches multiple violations in one segment", () => {
    const segments = [makeSegment("Guaranteed returns with no risk, plus 15% profit.")];
    const violations = evaluate(segments, rules);
    expect(violations.length).toBeGreaterThanOrEqual(3);
  });

  it("is case-insensitive", () => {
    const segments = [makeSegment("GUARANTEED RETURNS every single time.")];
    const violations = evaluate(segments, rules);
    expect(violations.length).toBeGreaterThan(0);
  });

  it("ignores segments with empty text", () => {
    const segments = [
      { index: 0, start: "00:00:01.000", end: "00:00:03.000", text: "   " },
    ];
    expect(evaluate(segments, rules)).toHaveLength(0);
  });

  it("handles multiple segments independently", () => {
    const segments = [
      makeSegment("Clean statement here.", 0),
      makeSegment("We promise guaranteed returns.", 1),
    ];
    const violations = evaluate(segments, rules);
    expect(violations).toHaveLength(1);
    expect(violations[0].segment.index).toBe(1);
  });
});
