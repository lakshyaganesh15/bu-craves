export const CROWD_LEVELS = [
  { level: 1, label: "Quiet", hint: "No queue", color: "#52613B" },
  { level: 2, label: "Moderate", hint: "Short wait", color: "#C9A227" },
  { level: 3, label: "Busy", hint: "Expect a queue", color: "#E8873A" },
  { level: 4, label: "Packed", hint: "Long wait", color: "#C93A2A" },
] as const;
export const crowdLabel = (level: number | null | undefined) => CROWD_LEVELS.find((c) => c.level === level);
