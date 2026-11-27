"use client";
import { useMemo, useState, useTransition } from "react";
import { addMenuItem, removeMenuItem } from "@/actions/admin";
import { MEALS, WEEKDAYS, weekdayIST, type Meal } from "@/lib/menu";
import type { AdminDish, AdminPlace } from "./AdminForms";

export interface AdminMenuItem { id: string; placeId: string; dishId: string; weekday: number; meal: Meal; date?: string | null }

const isoWeekday = (iso: string) => { const d = new Date(`${iso}T00:00:00Z`).getUTCDay(); return d === 0 ? 7 : d; };

/** Menu editor. Places with a menu per DATE (Gobble Mess) get a date picker; the others a weekly pattern (pick a weekday). */
export function MenuEditor({ places, dishes, items, datedPlaceIds = [], todayIso = "" }: { places: AdminPlace[]; dishes: AdminDish[]; items: AdminMenuItem[]; datedPlaceIds?: string[]; todayIso?: string }) {
  const eligible = places.filter((p) => p.type !== "restaurant");
  const [placeId, setPlaceId] = useState(eligible[0]?.id ?? "");
  const [day, setDay] = useState(weekdayIST());
  const [date, setDate] = useState(todayIso);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const placeDishes = useMemo(() => dishes.filter((d) => d.placeId === placeId && d.active), [dishes, placeId]);
  const dishName = useMemo(() => new Map(dishes.map((d) => [d.id, d.name])), [dishes]);
  const dated = datedPlaceIds.includes(placeId);
  const dayItems = dated ? items.filter((i) => i.placeId === placeId && i.date === date) : items.filter((i) => i.placeId === placeId && !i.date && i.weekday === day);
  const dayLabel = dated ? (date ? new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }) : "pick a date") : WEEKDAYS[day - 1].long;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setError("");
    start(async () => { const r = await fn(); if (!r.ok) setError(r.error ?? "Failed."); });
  };

  if (!eligible.length) return <p className="card p-5 text-ink/60">Add a mess or food point first.</p>;

  return (
    <div className="card space-y-5 p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label htmlFor="mn-place" className="mb-1 block text-sm font-semibold">Place</label>
          <select id="mn-place" className="input" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            {eligible.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {dated ? (
          <div>
            <label htmlFor="mn-date" className="mb-1 block text-sm font-semibold">Date</label>
            <input id="mn-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        ) : (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="Day">
            {WEEKDAYS.map((d) => <button key={d.n} className="chip !px-3.5" aria-pressed={day === d.n} onClick={() => setDay(d.n)}>{d.short}</button>)}
          </div>
        )}
      </div>

      {placeDishes.length === 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This place has no dishes yet. Add dishes above first, then build the menu.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {MEALS.map((m) => {
          const here = dayItems.filter((i) => i.meal === m.key);
          const taken = new Set(here.map((i) => i.dishId));
          const options = placeDishes.filter((d) => !taken.has(d.id));
          return (
            <div key={m.key} className="rounded-lg bg-cream/70 p-3 ring-1 ring-line">
              <p className="mb-2 text-sm font-extrabold">{m.label} <span className="font-normal text-ink/40">· {dayLabel}</span></p>
              <ul className="mb-2 flex min-h-8 flex-wrap gap-1.5">
                {here.length === 0 && <li className="text-xs text-ink/40">Nothing added</li>}
                {here.map((i) => (
                  <li key={i.id} className="flex items-center gap-1 rounded-full bg-white py-1 pl-3 pr-1 text-sm font-semibold ring-1 ring-line">
                    {dishName.get(i.dishId) ?? "Dish"}
                    <button disabled={pending} onClick={() => run(() => removeMenuItem(i.id))} aria-label={`Remove ${dishName.get(i.dishId)}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-ink/50 hover:bg-red-50 hover:text-red-700">×</button>
                  </li>
                ))}
              </ul>
              <label className="sr-only" htmlFor={`add-${m.key}`}>Add dish to {m.label}</label>
              <select id={`add-${m.key}`} className="input !min-h-10 !py-1 text-sm" value="" disabled={pending || options.length === 0 || (dated && !date)}
                onChange={(e) => { const dishId = e.target.value; if (dishId) run(() => addMenuItem(dated ? { placeId, dishId, weekday: isoWeekday(date), meal: m.key, date } : { placeId, dishId, weekday: day, meal: m.key })); }}>
                <option value="">{options.length ? "+ Add dish…" : "All dishes added"}</option>
                {options.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}
