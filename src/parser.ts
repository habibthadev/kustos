import type { Segment } from "./types.js";

function stripBOM(content: string): string {
  return content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;
}

function normalizeLineEndings(content: string): string {
  return content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function isTimeLine(line: string): boolean {
  return line.includes("-->") && /\d/.test(line);
}

function parseVTT(content: string): Segment[] {
  const cleaned = normalizeLineEndings(stripBOM(content));
  const blocks = cleaned.split(/\n\n+/);
  const segments: Segment[] = [];

  for (const block of blocks) {
    const lines = block.trim().split("\n").filter(Boolean);
    if (!lines.length) continue;

    const timeLineIndex = lines.findIndex(isTimeLine);
    if (timeLineIndex === -1) continue;

    const parts = lines[timeLineIndex].split("-->");
    if (parts.length < 2) continue;

    const start = parts[0].trim();
    const end = parts[1].trim().split(" ")[0];
    const text = lines
      .slice(timeLineIndex + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .trim();

    if (!text) continue;

    segments.push({ index: segments.length, start, end, text });
  }

  return segments;
}

function parseSRT(content: string): Segment[] {
  const cleaned = normalizeLineEndings(stripBOM(content));
  const blocks = cleaned.split(/\n\n+/);
  const segments: Segment[] = [];

  for (const block of blocks) {
    const lines = block.trim().split("\n").filter(Boolean);
    if (lines.length < 2) continue;

    const timeLineIndex = lines.findIndex(isTimeLine);
    if (timeLineIndex === -1) continue;

    const parts = lines[timeLineIndex].split("-->");
    if (parts.length < 2) continue;

    const start = parts[0].trim();
    const end = parts[1].trim();
    const text = lines
      .slice(timeLineIndex + 1)
      .join(" ")
      .trim();

    if (!text) continue;

    const rawIndex = parseInt(lines[0], 10);
    const index = Number.isNaN(rawIndex) ? segments.length : rawIndex;

    segments.push({ index, start, end, text });
  }

  return segments;
}

export function parseTranscript(content: string, ext: string): Segment[] {
  if (ext === ".vtt") return parseVTT(content);
  if (ext === ".srt") return parseSRT(content);
  throw new Error(`Unsupported format: ${ext}. Use .vtt or .srt`);
}
