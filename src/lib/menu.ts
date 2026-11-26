export type Meal = "breakfast" | "lunch" | "snacks" | "dinner";

export const MEALS: { key: Meal; label: string; hint: string }[] = [
  { key: "breakfast", label: "Breakfast", hint: "morning" },
  { key: "lunch", label: "Lunch", hint: "afternoon" },
  { key: "snacks", label: "Evening Snacks", hint: "evening" },
  { key: "dinner", label: "Dinner", hint: "night" },
];
export const MEAL_LABEL: Record<Meal, string> = { breakfast: "Breakfast", lunch: "Lunch", snacks: "Evening Snacks", dinner: "Dinner" };
export const isMeal = (v: unknown): v is Meal => v === "breakfast" || v === "lunch" || v === "snacks" || v === "dinner";

/** 1 = Monday … 7 = Sunday (matches menu_items.weekday). */
export const WEEKDAYS = [
  { n: 1, short: "Mon", long: "Monday" }, { n: 2, short: "Tue", long: "Tuesday" }, { n: 3, short: "Wed", long: "Wednesday" },
  { n: 4, short: "Thu", long: "Thursday" }, { n: 5, short: "Fri", long: "Friday" }, { n: 6, short: "Sat", long: "Saturday" },
  { n: 7, short: "Sun", long: "Sunday" },
] as const;

const SHORT_TO_N: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Weekday number in India time. */
export function weekdayIST(now: Date = new Date()): number {
  const w = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" }).format(now);
  return SHORT_TO_N[w] ?? 1;
}

/** Hour of day in India time (0–23). */
export function hourIST(now: Date = new Date()): number {
  const h = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(now);
  return Number(h) % 24;
}

/** Best guess of the current meal from the clock (India time). */
export function currentMealIST(now: Date = new Date()): Meal {
  const h = hourIST(now);
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  if (h < 19) return "snacks";
  return "dinner";
}

export interface MenuEntry { id: string; dishId: string; weekday: number; meal: Meal }
