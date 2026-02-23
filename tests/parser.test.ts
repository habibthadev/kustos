import { describe, it, expect } from "vitest";
import { parseTranscript } from "../src/parser.js";

const sampleVTT = `WEBVTT

00:00:01.000 --> 00:00:04.000
Hello and welcome to the call.

00:00:05.000 --> 00:00:09.000
Today we will discuss your investment options.

00:00:10.000 --> 00:00:14.000
We guarantee you will see returns.
`;

const sampleSRT = `1
00:00:01,000 --> 00:00:04,000
Hello and welcome to the call.

2
00:00:05,000 --> 00:00:09,000
Today we will discuss your investment options.

3
00:00:10,000 --> 00:00:14,000
We guarantee you will see returns.
`;

describe("parseTranscript", () => {
  it("parses VTT into segments", () => {
    const segments = parseTranscript(sampleVTT, ".vtt");
    expect(segments).toHaveLength(3);
    expect(segments[0].text).toBe("Hello and welcome to the call.");
    expect(segments[0].start).toBe("00:00:01.000");
    expect(segments[0].end).toBe("00:00:04.000");
  });

  it("parses SRT into segments", () => {
    const segments = parseTranscript(sampleSRT, ".srt");
    expect(segments).toHaveLength(3);
    expect(segments[1].text).toBe("Today we will discuss your investment options.");
    expect(segments[1].index).toBe(2);
  });

  it("throws on unsupported extension", () => {
    expect(() => parseTranscript("content", ".txt")).toThrow("Unsupported format");
  });

  it("skips VTT blocks with no text", () => {
    const vtt = `WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n\n00:00:04.000 --> 00:00:06.000\nActual content here.\n`;
    const segments = parseTranscript(vtt, ".vtt");
    expect(segments).toHaveLength(1);
    expect(segments[0].text).toBe("Actual content here.");
  });

  it("handles CRLF line endings", () => {
    const crlf = sampleVTT.replace(/\n/g, "\r\n");
    const segments = parseTranscript(crlf, ".vtt");
    expect(segments.length).toBeGreaterThan(0);
    expect(segments[0].text).toBe("Hello and welcome to the call.");
  });

  it("strips BOM from VTT files", () => {
    const withBOM = "\uFEFF" + sampleVTT;
    const segments = parseTranscript(withBOM, ".vtt");
    expect(segments.length).toBeGreaterThan(0);
  });

  it("tolerates extra blank lines between blocks", () => {
    const loose = sampleVTT.replace(/\n\n/g, "\n\n\n\n");
    const segments = parseTranscript(loose, ".vtt");
    expect(segments).toHaveLength(3);
  });
});
