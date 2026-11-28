import { describe, expect, it } from "vitest";
import { activeStatus, istTimeToIso } from "@/lib/status";

const now = new Date("2026-11-28T08:00:00Z"); // 13:30 IST
const base = { level: 3, waitMinutes: 15, pausedUntil: null, note: "Rush", updatedAt: "2026-11-28T07:30:00Z" };

describe("official outlet status", () => {
  it("shows a fresh status", () => expect(activeStatus(base, now)?.level).toBe(3));
  it("hides a stale status", () => expect(activeStatus({ ...base, updatedAt: "2026-11-28T03:00:00Z" }, now)).toBeNull());
  it("keeps a live pause even when the rest is stale, and drops pauses that already ended", () => {
    const stale = { ...base, updatedAt: "2026-11-28T03:00:00Z" };
    const live = activeStatus({ ...stale, pausedUntil: "2026-11-28T09:00:00Z" }, now);
    expect(live?.pausedUntil).toBe("2026-11-28T09:00:00Z");
    expect(live?.level).toBeNull();
    expect(activeStatus({ ...base, pausedUntil: "2026-11-28T07:00:00Z" }, now)?.pausedUntil).toBeNull();
  });
  it("turns a clock time in India into a timestamp, only for later today", () => {
    expect(istTimeToIso("14:30", "2026-11-28", now)).toBe("2026-11-28T09:00:00.000Z");
    expect(istTimeToIso("13:00", "2026-11-28", now)).toBeNull();
    expect(istTimeToIso("25:99", "2026-11-28", now)).toBeNull();
  });
});
