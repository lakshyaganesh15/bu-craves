export type Meal = "breakfast" | "lunch" | "snacks" | "dinner";

/** Real serving windows of the campus mess (India time), in minutes after midnight. */
export const MEALS: { key: Meal; label: string; hint: string; start: number; end: number; time: string }[] = [
  { key: "breakfast", label: "Breakfast", hint: "morning", start: 7 * 60 + 30, end: 9 * 60 + 30, time: "7:30 – 9:30 AM" },
  { key: "lunch", label: "Lunch", hint: "afternoon", start: 12 * 60, end: 15 * 60, time: "12:00 – 3:00 PM" },
  { key: "snacks", label: "Evening Snacks", hint: "evening", start: 17 * 60, end: 18 * 60, time: "5:00 – 6:00 PM" },
  { key: "dinner", label: "Dinner", hint: "night", start: 20 * 60, end: 22 * 60, time: "8:00 – 10:00 PM" },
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

/** Minutes after midnight in India time. */
export function minutesIST(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return (get("hour") % 24) * 60 + get("minute");
}

/** The meal being served right now, or null between meals. */
export function servingNowIST(now: Date = new Date()): Meal | null {
  const m = minutesIST(now);
  return MEALS.find((x) => m >= x.start && m < x.end)?.key ?? null;
}

/** Default meal for a new review: the one being served, else the last one that finished (before breakfast: breakfast). */
export function currentMealIST(now: Date = new Date()): Meal {
  const m = minutesIST(now);
  const serving = servingNowIST(now);
  if (serving) return serving;
  const finished = MEALS.filter((x) => x.end <= m);
  return finished.length ? finished[finished.length - 1].key : "breakfast";
}

/** For "on the menu now": the meal being served, else the next one today, else the last one. */
export function nextMealIST(now: Date = new Date()): Meal {
  const m = minutesIST(now);
  return MEALS.find((x) => m < x.end)?.key ?? "dinner";
}

export interface MenuEntry { id: string; dishId: string; weekday: number; meal: Meal }

/** Order of food groups inside one meal on screen: main food first, drinks always last. */
export const CATEGORY_ORDER = ["Breakfast", "Egg", "Snacks", "Main Course", "Dal", "Rice", "Roti", "Sambar", "Sides", "Raita", "Salad", "Soup", "Fruits", "Cereals", "Bread", "Desserts", "Drinks"];
export const categoryRank = (c: string): number => { const i = CATEGORY_ORDER.indexOf(c); return i === -1 ? CATEGORY_ORDER.length - 1.5 : i; };
export function sortForMeal<T extends { category: string; name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => categoryRank(a.category) - categoryRank(b.category) || a.name.localeCompare(b.name));
}
/** Has this meal started yet (India time)? Dated mess menus can only be rated from then until the end of the day. */
export const mealStarted = (meal: Meal, now: Date = new Date()): boolean => minutesIST(now) >= (MEALS.find((m) => m.key === meal)?.start ?? 0);
