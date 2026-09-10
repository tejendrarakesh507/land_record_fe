import {
  confidenceGrade,
  formatBytes,
  formatDateTime,
  formatPercent,
  humanize,
  statusTone,
} from "@/lib/format";

test("confidence grades follow spec thresholds", () => {
  expect(confidenceGrade(95).label).toBe("Excellent");
  expect(confidenceGrade(90).label).toBe("Excellent");
  expect(confidenceGrade(89.9).label).toBe("Good");
  expect(confidenceGrade(75).label).toBe("Good");
  expect(confidenceGrade(74.9).label).toBe("Fair");
  expect(confidenceGrade(60).label).toBe("Fair");
  expect(confidenceGrade(12).label).toBe("Needs checking");
  expect(confidenceGrade(null).label).toBe("—");
});

test("confidence grades carry spec tones", () => {
  expect(confidenceGrade(95)).toEqual({ label: "Excellent", tone: "emerald" });
  expect(confidenceGrade(80)).toEqual({ label: "Good", tone: "sky" });
  expect(confidenceGrade(65)).toEqual({ label: "Fair", tone: "amber" });
  expect(confidenceGrade(10)).toEqual({ label: "Needs checking", tone: "rose" });
  expect(confidenceGrade(null)).toEqual({ label: "—", tone: "rose" });
  expect(confidenceGrade(undefined).label).toBe("—");
});

test("formatBytes and percent", () => {
  expect(formatBytes(512)).toBe("512 B");
  expect(formatBytes(2048)).toBe("2.0 KB");
  expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  expect(formatPercent(96.25)).toBe("96.3%");
});

test("formatPercent and formatDateTime render em dash for empty values", () => {
  expect(formatPercent(null)).toBe("—");
  expect(formatPercent(undefined)).toBe("—");
  expect(formatDateTime(null)).toBe("—");
  expect(formatDateTime(undefined)).toBe("—");
});

test("formatDateTime renders en-IN dd MMM yyyy, HH:mm style", () => {
  const out = formatDateTime("2026-03-14T09:30:00");
  expect(out).toMatch(/^14 Mar 2026/);
  expect(out).toContain("09:30");
  expect(out.toLowerCase()).not.toMatch(/am|pm/);
});

test("formatDateTime renders afternoon times in 24h HH:mm", () => {
  const out = formatDateTime("2026-03-14T14:05:00");
  expect(out).toContain("14:05");
  expect(out.toLowerCase()).not.toMatch(/am|pm/);
});

test("statusTone returns the spec badge classes per status", () => {
  expect(statusTone("validated")).toBe("bg-ok-soft text-ok ring-ok/20");
  expect(statusTone("needs_review")).toBe("bg-warn-soft text-warn ring-warn/25");
  expect(statusTone("human_verified")).toBe("bg-info-soft text-info ring-info/20");
  expect(statusTone("failed_ocr")).toBe("bg-bad-soft text-bad ring-bad/20");
  expect(statusTone("processing")).toBe(
    "bg-surface-2 text-ink-2 ring-line animate-pulse",
  );
});

test("statusTone maps duplicate to violet and falls back to slate", () => {
  expect(statusTone("duplicate")).toContain("bg-accent-soft text-accent-soft-ink");
  expect(statusTone("mystery")).toBe("bg-surface-2 text-ink-2 ring-line");
});

test("humanize converts snake_case to Title Case", () => {
  expect(humanize("needs_review")).toBe("Needs Review");
  expect(humanize("human_verified")).toBe("Human Verified");
});
