#!/usr/bin/env node
import { program } from "commander";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  statSync,
  mkdirSync,
} from "fs";
import { resolve, extname, basename, dirname } from "path";
import yaml from "js-yaml";
import chalk from "chalk";
import { parseTranscript } from "./parser.js";
import { evaluate } from "./engine.js";
import { generateHTML } from "./reporter.js";
import { validateRules } from "./validator.js";
import type { Rule, ScanResult } from "./types.js";

function abort(message: string): never {
  console.error(chalk.red(`error: ${message}`));
  process.exit(1);
}

program
  .name("kustos")
  .description("Compliance linter for call transcripts (.vtt / .srt)")
  .argument("<dir>", "Directory containing .vtt or .srt transcript files")
  .option("--rules <path>", "Path to YAML rules file (default: <dir>/kustos.yaml)")
  .option("--out <path>", "Output HTML report path", "./report/report.html")
  .action((dir: string, opts: { rules?: string; out: string }) => {
    const resolvedDir = resolve(dir);

    if (!existsSync(resolvedDir)) {
      abort(`Directory not found: ${resolvedDir}`);
    }

    if (!statSync(resolvedDir).isDirectory()) {
      abort(`Path is not a directory: ${resolvedDir}`);
    }

    const rulesPath = opts.rules
      ? resolve(opts.rules)
      : resolve(resolvedDir, "kustos.yaml");

    if (!existsSync(rulesPath)) {
      abort(
        opts.rules
          ? `Rules file not found: ${rulesPath}`
          : `No kustos.yaml found in ${resolvedDir}. Pass --rules <path> to specify one.`
      );
    }

    let rules: Rule[];
    try {
      const raw = yaml.load(readFileSync(rulesPath, "utf8"));
      const validation = validateRules(raw);
      if (!validation.ok) {
        abort(
          `Invalid rules file:\n${validation.errors.map((e) => `  - ${e}`).join("\n")}`
        );
      }
      rules = validation.rules;
    } catch (err) {
      abort(
        `Failed to parse rules file: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    let allFiles: string[];
    try {
      allFiles = readdirSync(resolvedDir).filter((f) =>
        [".vtt", ".srt"].includes(extname(f))
      );
    } catch {
      abort(`Cannot read directory: ${resolvedDir}`);
    }

    if (!allFiles.length) {
      console.log(chalk.yellow(`No .vtt or .srt files found in ${resolvedDir}`));
      process.exit(0);
    }

    console.log(chalk.bold(`\nScanning ${allFiles.length} file(s)...\n`));

    const results: ScanResult[] = [];

    for (const file of allFiles) {
      const filePath = resolve(resolvedDir, file);
      const ext = extname(file);

      let content: string;
      try {
        content = readFileSync(filePath, "utf8");
      } catch {
        console.warn(chalk.yellow(`  ${file} — skipped (unreadable)`));
        continue;
      }

      if (!content.trim()) {
        console.warn(chalk.yellow(`  ${file} — skipped (empty file)`));
        continue;
      }

      let segments;
      try {
        segments = parseTranscript(content, ext);
      } catch (err) {
        console.warn(
          chalk.yellow(
            `  ${file} — skipped (parse error: ${err instanceof Error ? err.message : String(err)})`
          )
        );
        continue;
      }

      if (!segments.length) {
        console.warn(chalk.yellow(`  ${file} — skipped (no parseable segments)`));
        continue;
      }

      const violations = evaluate(segments, rules);
      results.push({ file: basename(file), violations });

      const label =
        violations.length === 0
          ? chalk.green("clean")
          : chalk.red(`${violations.length} violation(s)`);

      console.log(`  ${chalk.cyan(file)} — ${label}`);
    }

    if (!results.length) {
      console.log(chalk.yellow("\nNo files were successfully scanned."));
      process.exit(0);
    }

    let html: string;
    try {
      const outPath = resolve(opts.out);
      mkdirSync(dirname(outPath), { recursive: true });
      html = generateHTML(results);
      writeFileSync(outPath, html, "utf8");
    } catch (err) {
      abort(
        `Failed to write report: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    const total = results.reduce((n, r) => n + r.violations.length, 0);
    const hasHigh = results
      .flatMap((r) => r.violations)
      .some((v) => v.severity === "high");

    console.log(`\n${chalk.bold("Report:")} ${opts.out}`);
    console.log(
      `${chalk.bold("Summary:")} ${total} violation(s) across ${results.length} file(s)\n`
    );

    process.exit(hasHigh ? 1 : 0);
  });

program.parse();
