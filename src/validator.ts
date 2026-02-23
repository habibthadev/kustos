import type { Rule } from "./types.js";

const VALID_TYPES = new Set(["keyword", "regex"]);
const VALID_SEVERITIES = new Set(["low", "medium", "high"]);

type ValidationResult = { ok: true; rules: Rule[] } | { ok: false; errors: string[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateRule(rule: unknown, index: number): string[] {
  const errors: string[] = [];
  const prefix = `Rule[${index}]`;

  if (!isRecord(rule)) {
    return [`${prefix}: must be an object`];
  }

  if (!rule.id || typeof rule.id !== "string") {
    errors.push(`${prefix}: "id" must be a non-empty string`);
  }

  if (!rule.description || typeof rule.description !== "string") {
    errors.push(`${prefix}: "description" must be a non-empty string`);
  }

  if (!rule.type || !VALID_TYPES.has(rule.type as string)) {
    errors.push(`${prefix}: "type" must be "keyword" or "regex"`);
  }

  if (!rule.pattern || typeof rule.pattern !== "string") {
    errors.push(`${prefix}: "pattern" must be a non-empty string`);
  } else if (rule.type === "regex") {
    try {
      new RegExp(rule.pattern);
    } catch {
      errors.push(
        `${prefix}: "pattern" is an invalid regular expression — ${rule.pattern}`
      );
    }
  }

  if (!rule.severity || !VALID_SEVERITIES.has(rule.severity as string)) {
    errors.push(`${prefix}: "severity" must be "low", "medium", or "high"`);
  }

  return errors;
}

export function validateRules(raw: unknown): ValidationResult {
  if (!Array.isArray(raw)) {
    return { ok: false, errors: ["Rules file must be a YAML array of rule objects"] };
  }

  if (raw.length === 0) {
    return { ok: false, errors: ["Rules file must contain at least one rule"] };
  }

  const errors = raw.flatMap((rule, i) => validateRule(rule, i));

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const ids = raw.map((r) => (r as Record<string, unknown>).id as string);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (duplicates.length > 0) {
    return {
      ok: false,
      errors: [`Duplicate rule IDs found: ${[...new Set(duplicates)].join(", ")}`],
    };
  }

  return { ok: true, rules: raw as Rule[] };
}
