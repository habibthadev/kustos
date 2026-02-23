export interface Segment {
  index: number;
  start: string;
  end: string;
  text: string;
}

export interface Rule {
  id: string;
  description: string;
  type: "keyword" | "regex";
  pattern: string;
  severity: "low" | "medium" | "high";
}

export interface Violation {
  ruleId: string;
  description: string;
  severity: Rule["severity"];
  segment: Segment;
  match: string;
}

export interface ScanResult {
  file: string;
  violations: Violation[];
}
