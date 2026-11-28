export interface OfficialStatus { level: number | null; waitMinutes: number | null; pausedUntil: string | null; note: string | null; updatedAt: string }

const FRESH_MS = 3 * 60 * 60 * 1000; // a status posted more than 3 hours ago is treated as stale and hidden

/** The manager's status if it is still worth showing: fresh, or a pause that has not ended yet. Past pauses are dropped. */
export function activeStatus(s: OfficialStatus | null, now: Date = new Date()): OfficialStatus | null {
  if (!s) return null;
  const pause = s.pausedUntil && new Date(s.pausedUntil).getTime() > now.getTime() ? s.pausedUntil : null;
  const fresh = now.getTime() - new Date(s.updatedAt).getTime() < FRESH_MS;
  if (!fresh && !pause) return null;
  const out: OfficialStatus = { ...s, pausedUntil: pause };
  if (!fresh) { out.level = null; out.waitMinutes = null; out.note = null; }
  return out.level == null && out.waitMinutes == null && !out.pausedUntil && !out.note ? null : out;
}

/** Today's "HH:MM" in India time -> ISO timestamp, or null if the time is not later than now. */
export function istTimeToIso(hhmm: string, today: string, now: Date = new Date()): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) return null;
  const d = new Date(`${today}T${hhmm}:00+05:30`);
  return d.getTime() > now.getTime() ? d.toISOString() : null;
}

export const fmtIstTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
export const WAIT_CHOICES = [0, 5, 10, 15, 20, 30, 45, 60];
