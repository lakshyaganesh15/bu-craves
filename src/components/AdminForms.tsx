"use client";
import { useState, useTransition } from "react";
import { saveDish, savePlace } from "@/actions/admin";
import { FOOD_PREF_LABEL, PLACE_TYPE_LABEL, type FoodPref, type PlaceType } from "@/lib/types";

export interface AdminPlace { id: string; name: string; type: PlaceType; description: string; active: boolean }
export interface AdminDish { id: string; placeId: string; name: string; category: string; price: number | null; priceNote: string | null; foodPref: FoodPref; verified: boolean; active: boolean }

function Notice({ r }: { r: { ok: boolean; text: string } | null }) {
  if (!r) return null;
  return <p role={r.ok ? "status" : "alert"} className={`rounded-lg p-3 text-sm font-medium ${r.ok ? "bg-olive-50 text-leaf" : "bg-red-50 text-red-700"}`}>{r.text}</p>;
}

function PlaceForm({ places }: { places: AdminPlace[] }) {
  const [id, setId] = useState("");
  const cur = places.find((p) => p.id === id);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form key={id} className="card space-y-4 p-5" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      start(async () => {
        const r = await savePlace({ id: id || undefined, name: f.get("name"), type: f.get("type"), description: f.get("description"), active: f.get("active") === "on" });
        setMsg({ ok: r.ok, text: r.ok ? r.message ?? "Saved." : r.error ?? "Failed." });
      });
    }}>
      <h2 className="font-display text-xl font-bold">{id ? "Edit place" : "Add place"}</h2>
      <div>
        <label htmlFor="pl-sel" className="mb-1 block text-sm font-semibold">Editing</label>
        <select id="pl-sel" className="input" value={id} onChange={(e) => { setId(e.target.value); setMsg(null); }}>
          <option value="">➕ New place</option>
          {places.map((p) => <option key={p.id} value={p.id}>{p.name}{p.active ? "" : " (inactive)"}</option>)}
        </select>
      </div>
      <div><label htmlFor="pl-name" className="mb-1 block text-sm font-semibold">Name</label>
        <input id="pl-name" name="name" required minLength={2} maxLength={80} defaultValue={cur?.name ?? ""} className="input" /></div>
      <div><label htmlFor="pl-type" className="mb-1 block text-sm font-semibold">Type</label>
        <select id="pl-type" name="type" defaultValue={cur?.type ?? "food_point"} className="input">
          {(Object.keys(PLACE_TYPE_LABEL) as PlaceType[]).map((t) => <option key={t} value={t}>{PLACE_TYPE_LABEL[t]}</option>)}
        </select></div>
      <div><label htmlFor="pl-desc" className="mb-1 block text-sm font-semibold">Description</label>
        <textarea id="pl-desc" name="description" maxLength={300} rows={2} defaultValue={cur?.description ?? ""} className="input resize-none" /></div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" name="active" defaultChecked={cur?.active ?? true} className="h-5 w-5 accent-[#D94F30]" /> Active (visible to students)</label>
      <Notice r={msg} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Saving…" : id ? "Save place" : "Add place"}</button>
    </form>
  );
}

export function DishForm({ places, dishes }: { places: AdminPlace[]; dishes: AdminDish[] }) {
  const [placeId, setPlaceId] = useState(places[0]?.id ?? "");
  const [id, setId] = useState("");
  const cur = dishes.find((d) => d.id === id);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const list = dishes.filter((d) => d.placeId === placeId);
  return (
    <form key={id + placeId} className="card space-y-4 p-5" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      start(async () => {
        const r = await saveDish({
          id: id || undefined, placeId, name: f.get("name"), category: f.get("category"), price: f.get("price"), priceNote: f.get("priceNote"),
          foodPref: f.get("foodPref"), verified: f.get("verified") === "on", active: f.get("active") === "on",
        });
        setMsg({ ok: r.ok, text: r.ok ? r.message ?? "Saved." : r.error ?? "Failed." });
      });
    }}>
      <h2 className="font-display text-xl font-bold">{id ? "Edit dish" : "Add dish"}</h2>
      <div><label htmlFor="d-place" className="mb-1 block text-sm font-semibold">Place</label>
        <select id="d-place" className="input" value={placeId} onChange={(e) => { setPlaceId(e.target.value); setId(""); setMsg(null); }}>
          {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></div>
      <div><label htmlFor="d-sel" className="mb-1 block text-sm font-semibold">Editing</label>
        <select id="d-sel" className="input" value={id} onChange={(e) => { setId(e.target.value); setMsg(null); }}>
          <option value="">➕ New dish</option>
          {list.map((d) => <option key={d.id} value={d.id}>{d.name}{d.active ? "" : " (inactive)"}</option>)}
        </select></div>
      <div><label htmlFor="d-name" className="mb-1 block text-sm font-semibold">Dish name</label>
        <input id="d-name" name="name" required minLength={2} maxLength={80} defaultValue={cur?.name ?? ""} className="input" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="d-cat" className="mb-1 block text-sm font-semibold">Category</label>
          <input id="d-cat" name="category" required minLength={2} maxLength={40} defaultValue={cur?.category ?? ""} placeholder="e.g. Biryani" className="input" /></div>
        <div><label htmlFor="d-price" className="mb-1 block text-sm font-semibold">Price (₹, optional)</label>
          <input id="d-price" name="price" type="number" inputMode="decimal" min={0} max={100000} step="0.5" defaultValue={cur?.price ?? ""} className="input" /></div>
      </div>
      <div><label htmlFor="d-note" className="mb-1 block text-sm font-semibold">Price note <span className="font-normal text-ink/45">(optional, e.g. Half ₹140)</span></label>
        <input id="d-note" name="priceNote" maxLength={80} defaultValue={cur?.priceNote ?? ""} className="input" /></div>
      <div><label htmlFor="d-pref" className="mb-1 block text-sm font-semibold">Food preference</label>
        <select id="d-pref" name="foodPref" defaultValue={cur?.foodPref ?? "unspecified"} className="input">
          {(Object.keys(FOOD_PREF_LABEL) as FoodPref[]).map((p) => <option key={p} value={p}>{FOOD_PREF_LABEL[p]}</option>)}
        </select></div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" name="verified" defaultChecked={cur?.verified ?? true} className="h-5 w-5 accent-[#D94F30]" /> Verified (untick = “unverified, editable”)</label>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" name="active" defaultChecked={cur?.active ?? true} className="h-5 w-5 accent-[#D94F30]" /> Active (students can rate it)</label>
      <Notice r={msg} />
      <button className="btn btn-primary w-full" disabled={pending || !placeId}>{pending ? "Saving…" : id ? "Save dish" : "Add dish"}</button>
    </form>
  );
}

export function AdminForms({ places, dishes }: { places: AdminPlace[]; dishes: AdminDish[] }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PlaceForm places={places} />
      <DishForm places={places} dishes={dishes} />
    </div>
  );
}
