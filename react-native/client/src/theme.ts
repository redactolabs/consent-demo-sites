// The demo company's colours and spacing, kept in one place so screens stay consistent.

export const colors = {
  background: "#0f172a",
  surface: "#1e293b",
  border: "#334155",
  text: "#f8fafc",
  textMuted: "#94a3b8",
  textFaint: "#64748b",
  accent: "#818cf8",
  onAccent: "#0f172a",
  danger: "#f87171",
  dangerSurface: "rgba(248, 113, 113, 0.1)",
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  md: 12,
  lg: 20,
} as const;
