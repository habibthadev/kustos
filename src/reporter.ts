import type { ScanResult, Violation } from "./types.js";

const SEVERITY_CONFIG: Record<
  string,
  { bg: string; text: string; dot: string; label: string }
> = {
  high: { bg: "#fff1f1", text: "#c0392b", dot: "#e53935", label: "High" },
  medium: { bg: "#fff8f0", text: "#b45309", dot: "#f59e0b", label: "Medium" },
  low: { bg: "#f0fdf4", text: "#166534", dot: "#22c55e", label: "Low" },
};

const ICONS = {
  file: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  clock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  alert: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightMatch(text: string, match: string): string {
  const escaped = match.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return escapeHtml(text).replace(
    new RegExp(escapeHtml(escaped), "gi"),
    (m) => `<mark>${m}</mark>`
  );
}

function countBySeverity(violations: Violation[], severity: string): number {
  return violations.filter((v) => v.severity === severity).length;
}

function renderBadge(severity: keyof typeof SEVERITY_CONFIG): string {
  const cfg = SEVERITY_CONFIG[severity];
  return `<span class="badge" style="background:${cfg.bg};color:${cfg.text}"><span class="dot" style="background:${cfg.dot}"></span>${cfg.label}</span>`;
}

function renderViolationRow(v: Violation): string {
  return `
  <tr>
    <td>${renderBadge(v.severity)}</td>
    <td><code>${escapeHtml(v.ruleId)}</code></td>
    <td class="desc-cell">${escapeHtml(v.description)}</td>
    <td><span class="timestamp">${ICONS.clock}${escapeHtml(v.segment.start)}</span></td>
    <td class="context-cell">${highlightMatch(v.segment.text, v.match)}</td>
  </tr>`;
}

function renderFileSection(result: ScanResult): string {
  const high = countBySeverity(result.violations, "high");
  const total = result.violations.length;

  if (total === 0) {
    return `
    <div class="file-card file-clean">
      <div class="file-header">
        <span class="file-icon">${ICONS.file}</span>
        <span class="file-name">${escapeHtml(result.file)}</span>
        <span class="clean-tag">${ICONS.check} Clean</span>
      </div>
    </div>`;
  }

  const statusColor = high > 0 ? "#e53935" : "#f59e0b";

  return `
  <div class="file-card">
    <div class="file-header">
      <span class="file-icon">${ICONS.file}</span>
      <span class="file-name">${escapeHtml(result.file)}</span>
      <span class="violation-count" style="color:${statusColor}">${total} violation${total === 1 ? "" : "s"}</span>
    </div>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Severity</th>
            <th>Rule</th>
            <th>Description</th>
            <th>Timestamp</th>
            <th>Context</th>
          </tr>
        </thead>
        <tbody>
          ${result.violations.map(renderViolationRow).join("")}
        </tbody>
      </table>
    </div>
  </div>`;
}

function renderStatCard(
  label: string,
  value: number,
  color: string,
  dotColor: string
): string {
  return `
  <div class="stat-card">
    <span class="stat-dot" style="background:${dotColor}"></span>
    <div>
      <div class="stat-value" style="color:${color}">${value}</div>
      <div class="stat-label">${label}</div>
    </div>
  </div>`;
}

export function generateHTML(results: ScanResult[]): string {
  const allViolations = results.flatMap((r) => r.violations);
  const high = countBySeverity(allViolations, "high");
  const medium = countBySeverity(allViolations, "medium");
  const low = countBySeverity(allViolations, "low");
  const total = allViolations.length;
  const cleanFiles = results.filter((r) => r.violations.length === 0).length;
  const generatedAt = new Date().toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>kustos — Compliance Report</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :root {
      --font: "Inter", system-ui, -apple-system, sans-serif;
      --color-bg: #ffffff;
      --color-surface: #ffffff;
      --color-surface-subtle: #fafafa;
      --color-border: #e8e8e8;
      --color-border-subtle: #f0f0f0;
      --color-text-primary: #121212;
      --color-text-secondary: #636363;
      --color-text-muted: #9b9b9b;
      --color-accent: #5c4dff;
      --color-accent-subtle: #f0eeff;
      --shadow-card: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
      --shadow-elevated: rgba(0,0,0,0.08) 0px 5px 13px -3px, rgba(0,0,0,0.04) 0px 0.5px 0px 0.5px;
      --radius-sm: 8px;
      --radius-md: 12px;
      --radius-lg: 16px;
    }

    body {
      font-family: var(--font);
      font-size: 14px;
      line-height: 1.5;
      color: var(--color-text-primary);
      background: var(--color-bg);
      padding: 0;
      min-height: 100vh;
      -webkit-font-smoothing: antialiased;
    }

    .page {
      max-width: 1080px;
      margin: 0 auto;
      padding: 48px 24px 80px;
    }

    header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 40px;
      flex-wrap: wrap;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-mark {
      width: 36px;
      height: 36px;
      background: var(--color-accent-subtle);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--color-accent);
      flex-shrink: 0;
    }

    .header-titles h1 {
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.03em;
      color: var(--color-text-primary);
      line-height: 1.2;
    }

    .header-titles p {
      font-size: 13px;
      color: var(--color-text-muted);
      margin-top: 2px;
      letter-spacing: 0;
    }

    .header-meta {
      text-align: right;
      flex-shrink: 0;
    }

    .header-meta .generated {
      font-size: 12px;
      color: var(--color-text-muted);
      line-height: 1.4;
    }

    .header-meta .generated strong {
      display: block;
      font-weight: 500;
      color: var(--color-text-secondary);
      font-size: 12px;
    }

    .divider {
      height: 1px;
      background: var(--color-border);
      margin-bottom: 32px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 40px;
    }

    .stat-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 16px 18px;
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: var(--shadow-card);
    }

    .stat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .stat-value {
      font-size: 24px;
      font-weight: 600;
      letter-spacing: -0.04em;
      line-height: 1;
    }

    .stat-label {
      font-size: 12px;
      color: var(--color-text-muted);
      margin-top: 3px;
      font-weight: 500;
    }

    .section-label {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--color-text-muted);
      margin-bottom: 12px;
    }

    .file-card {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      margin-bottom: 16px;
      overflow: hidden;
      background: var(--color-surface);
      box-shadow: var(--shadow-card);
      transition: box-shadow 0.15s ease;
    }

    .file-card:hover {
      box-shadow: var(--shadow-elevated);
    }

    .file-clean {
      background: #fafffe;
      border-color: #d1fae5;
    }

    .file-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 18px;
      background: var(--color-surface-subtle);
      border-bottom: 1px solid var(--color-border-subtle);
    }

    .file-clean .file-header {
      background: #f0fdf9;
      border-bottom-color: #d1fae5;
    }

    .file-icon {
      color: var(--color-text-muted);
      display: flex;
      align-items: center;
      flex-shrink: 0;
    }

    .file-name {
      font-size: 13px;
      font-weight: 500;
      color: var(--color-text-primary);
      letter-spacing: -0.01em;
      flex: 1;
      font-family: "SFMono-Regular", "Consolas", "Liberation Mono", monospace;
    }

    .violation-count {
      font-size: 12px;
      font-weight: 600;
    }

    .clean-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 500;
      color: #16a34a;
    }

    .table-scroll {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    thead tr {
      background: var(--color-surface-subtle);
      border-bottom: 1px solid var(--color-border);
    }

    th {
      padding: 10px 16px;
      text-align: left;
      font-size: 11px;
      font-weight: 600;
      color: var(--color-text-muted);
      letter-spacing: 0.06em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    td {
      padding: 12px 16px;
      border-bottom: 1px solid var(--color-border-subtle);
      vertical-align: top;
      line-height: 1.5;
    }

    tr:last-child td {
      border-bottom: none;
    }

    tbody tr:hover td {
      background: #fafafa;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 10px 3px 7px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }

    .dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    code {
      font-family: "SFMono-Regular", "Consolas", "Liberation Mono", monospace;
      font-size: 11.5px;
      background: var(--color-surface-subtle);
      border: 1px solid var(--color-border);
      padding: 2px 6px;
      border-radius: 5px;
      color: var(--color-accent);
      white-space: nowrap;
    }

    .desc-cell {
      color: var(--color-text-secondary);
      min-width: 180px;
    }

    .timestamp {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: "SFMono-Regular", "Consolas", "Liberation Mono", monospace;
      font-size: 11.5px;
      color: var(--color-text-muted);
      white-space: nowrap;
    }

    .context-cell {
      color: var(--color-text-secondary);
      min-width: 200px;
      max-width: 380px;
    }

    mark {
      background: #fef3c7;
      color: #92400e;
      padding: 1px 3px;
      border-radius: 3px;
      font-weight: 500;
    }

    .empty-state {
      text-align: center;
      padding: 60px 24px;
      color: var(--color-text-muted);
    }

    .empty-state .empty-icon {
      width: 40px;
      height: 40px;
      background: #f0fdf4;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;
      color: #22c55e;
    }

    .empty-state p {
      font-size: 14px;
      font-weight: 500;
      color: var(--color-text-secondary);
    }

    .empty-state span {
      font-size: 13px;
      display: block;
      margin-top: 4px;
    }

    footer {
      margin-top: 56px;
      padding-top: 24px;
      border-top: 1px solid var(--color-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }

    .footer-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 500;
      color: var(--color-text-muted);
      letter-spacing: -0.01em;
    }

    .footer-brand .brand-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--color-accent);
    }

    .footer-right {
      font-size: 12px;
      color: var(--color-text-muted);
    }

    @media (max-width: 768px) {
      .page { padding: 32px 16px 60px; }

      header { flex-direction: column; gap: 12px; }
      .header-meta { text-align: left; }

      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }

      th:nth-child(3), td:nth-child(3),
      th:nth-child(4), td:nth-child(4) {
        display: none;
      }

      footer { flex-direction: column; gap: 8px; }
    }

    @media (max-width: 480px) {
      .stats-grid { grid-template-columns: 1fr 1fr; }

      th:nth-child(2), td:nth-child(2) { display: none; }

      .stat-value { font-size: 20px; }
    }

    @media print {
      body { background: white; }
      .file-card { box-shadow: none; border: 1px solid #ddd; break-inside: avoid; }
      .page { padding: 24px; }
    }
  </style>
</head>
<body>
  <div class="page">

    <header>
      <div class="header-left">
        <div class="logo-mark">${ICONS.shield}</div>
        <div class="header-titles">
          <h1>Compliance Report</h1>
          <p>kustos — transcript analysis</p>
        </div>
      </div>
      <div class="header-meta">
        <div class="generated">
          <strong>Generated</strong>
          ${generatedAt}
        </div>
      </div>
    </header>

    <div class="divider"></div>

    <div class="stats-grid">
      ${renderStatCard("High severity", high, "#e53935", "#e53935")}
      ${renderStatCard("Medium severity", medium, "#f59e0b", "#f59e0b")}
      ${renderStatCard("Low severity", low, "#22c55e", "#22c55e")}
      ${renderStatCard("Files clean", cleanFiles, "#5c4dff", "#5c4dff")}
    </div>

    <div class="section-label">${results.length} file${results.length === 1 ? "" : "s"} scanned</div>

    ${
      total === 0
        ? `<div class="empty-state">
            <div class="empty-icon">${ICONS.check}</div>
            <p>All files passed</p>
            <span>No compliance violations were found across ${results.length} file${results.length === 1 ? "" : "s"}.</span>
           </div>`
        : results.map(renderFileSection).join("\n")
    }

    <footer>
      <div class="footer-brand">
        <span class="brand-dot"></span>
        kustos
      </div>
      <div class="footer-right">${total} violation${total === 1 ? "" : "s"} · ${results.length} file${results.length === 1 ? "" : "s"} · ${generatedAt}</div>
    </footer>

  </div>
</body>
</html>`;
}
