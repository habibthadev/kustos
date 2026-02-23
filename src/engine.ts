import type { Rule, Segment, Violation } from "./types.js";

function buildPattern(rule: Rule): RegExp {
  if (rule.type === "regex") return new RegExp(rule.pattern, "gi");
  const escaped = rule.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(escaped, "gi");
}

function safeMatch(text: string, pattern: RegExp): RegExpMatchArray[] {
  try {
    pattern.lastIndex = 0;
    return [...text.matchAll(pattern)];
  } catch {
    return [];
  }
}

export function evaluate(segments: Segment[], rules: Rule[]): Violation[] {
  const violations: Violation[] = [];

  for (const segment of segments) {
    if (!segment.text.trim()) continue;

    for (const rule of rules) {
      const pattern = buildPattern(rule);
      const matches = safeMatch(segment.text, pattern);

      for (const match of matches) {
        if (!match[0]) continue;
        violations.push({
          ruleId: rule.id,
          description: rule.description,
          severity: rule.severity,
          segment,
          match: match[0],
        });
      }
    }
  }

  return violations;
}
