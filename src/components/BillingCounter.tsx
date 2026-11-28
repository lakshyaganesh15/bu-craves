"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import QRCode from "qrcode";
import { createBill, type CreatedBill } from "@/actions/billing";
import { BillSlip, inr } from "./BillSlip";
import { buildEscPos } from "@/lib/escpos";
import { connectDemo, connectSerial, connectUsb, printerSupport, type PrinterConn } from "@/lib/printer";

export interface BillDish { id: string; name: string; category: string; price: number; pref: string }
export interface DaySummary { bills: number; revenue: number; items: { name: string; qty: number; bills: number }[] }

const dot = (p: string) => (p === "veg" ? "bg-leaf" : p === "non_veg" ? "bg-red-600" : p === "egg" ? "bg-star" : "bg-ink/25");

export function BillingCounter({ place, dishes, day, siteUrl }: { place: { id: string; slug: string; name: string }; dishes: BillDish[]; day: DaySummary; siteUrl: string }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [bill, setBill] = useState<CreatedBill | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [auto, setAuto] = useState(false);
  const [pending, start] = useTransition();
  const [printer, setPrinter] = useState<PrinterConn | null>(null);
  const [pMsg, setPMsg] = useState("");
  const [support, setSupport] = useState({ usb: false, serial: false });
  useEffect(() => { setSupport(printerSupport()); }, []);
  async function connect(kind: "usb" | "serial") {
    setPMsg("");
    try { setPrinter(await (kind === "usb" ? connectUsb() : connectSerial())); }
    catch (e) { const m = e instanceof Error ? e.message : ""; setPMsg(/no device selected|cancel|aborted|No port selected/i.test(m) ? "" : /claim|access denied|busy/i.test(m) ? "Your computer is holding that printer. Close other apps using it, or use the normal print option." : m || "Could not connect."); }
  }
  const [sent, setSent] = useState("");
  async function disconnect() { await printer?.close(); setPrinter(null); }

  const rateUrl = `${siteUrl.replace(/\/$/, "")}/rate?place=${place.slug}`;
  const host = rateUrl.replace(/^https?:\/\//, "").split("/")[0];
  useEffect(() => { QRCode.toDataURL(rateUrl, { margin: 0, width: 280, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr(null)); }, [rateUrl]);
  useEffect(() => { if (bill && auto && qr) { const t = setTimeout(() => void printBill(), 1300); return () => clearTimeout(t); } }, [bill, auto, qr]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = useMemo(() => ["All", ...[...new Set(dishes.map((d) => d.category))]], [dishes]);
  const shown = dishes.filter((d) => (cat === "All" || d.category === cat) && d.name.toLowerCase().includes(q.trim().toLowerCase()));
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const lines = Object.entries(cart).filter(([, n]) => n > 0).map(([id, qty]) => ({ d: byId.get(id)!, qty })).filter((l) => l.d);
  const total = lines.reduce((n, l) => n + l.d.price * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const setQty = (id: string, delta: number) => setCart((c) => { const n = Math.max(0, Math.min(50, (c[id] ?? 0) + delta)); const next = { ...c, [id]: n }; if (!n) delete next[id]; return next; });

  function generate() {
    setError("");
    start(async () => {
      const r = await createBill(place.id, lines.map((l) => ({ dishId: l.d.id, qty: l.qty })));
      if (!r.ok) { setError(r.error); return; }
      setBill(r.bill); setCart({}); router.refresh();
    });
  }
  async function printBill() {
    if (!bill) return;
    if (!printer) { window.print(); return; }
    try {
      await printer.send(buildEscPos({ no: bill.no, at: bill.at, total: bill.total, place: place.name, items: bill.items, rateUrl }));
      setPMsg("");
      if (printer.kind === "demo") { setSent("Sent to the demo printer. A real printer would now print the slip."); setTimeout(() => setSent(""), 4000); }
    } catch { setPMsg("The printer did not respond. Check it is on and in range, reconnect it, or use the normal print dialog."); setPrinter(null); }
  }
  const max = Math.max(1, ...day.items.map((i) => i.qty));
  const slip = bill ? { no: bill.no, at: bill.at, total: bill.total, items: bill.items } : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        {/* DISH PICKER */}
        <section className="card p-4 sm:p-5" aria-label="Pick dishes">
          <div className="flex flex-wrap items-center gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="input max-w-xs" />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
              {cats.slice(0, 12).map((c) => <button key={c} type="button" className="chip !min-h-9 !px-3 text-sm" aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
            </div>
          </div>
          {dishes.length === 0 ? <p className="mt-6 text-ink/60">No active dishes yet. Add dishes in &ldquo;Update your menu&rdquo; on your outlet page.</p> : (
            <ul className="-mx-2 mt-2 grid max-h-[28rem] grid-cols-2 gap-2 overflow-y-auto p-2 sm:grid-cols-3">
              {shown.map((d) => {
                const n = cart[d.id] ?? 0;
                return (
                  <li key={d.id}>
                    <motion.button type="button" whileTap={reduce ? undefined : { scale: 0.95 }} onClick={() => setQty(d.id, 1)}
                      className={`relative flex h-full w-full flex-col items-start rounded-xl border p-3 text-left transition-colors ${n ? "border-brand bg-brand-50" : "border-line bg-paper hover:border-ink/30"}`}>
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ink/50"><span className={`h-2 w-2 rounded-full ${dot(d.pref)}`} aria-hidden="true" />{d.category}</span>
                      <span className="font-display mt-1 text-[0.95rem] font-bold leading-tight">{d.name}</span>
                      <span className="mt-auto pt-2 text-sm font-bold text-brand">{d.price ? inr(d.price) : "set price"}</span>
                      <AnimatePresence>{n > 0 && <motion.span key="b" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}
                        className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-cream">{n}</motion.span>}</AnimatePresence>
                    </motion.button>
                  </li>
                );
              })}
              {shown.length === 0 && <li className="col-span-full text-sm text-ink/60">Nothing matches.</li>}
            </ul>
          )}
        </section>

        {/* ORDER + SLIP */}
        <section className="space-y-4" aria-label="Current order">
          <div className="card p-4 sm:p-5" aria-label="Printer">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${printer ? "bg-leaf" : "bg-ink/25"}`} aria-hidden="true" />
                <h2 className="font-display text-lg font-bold">Printer</h2>
                <span className="text-sm text-ink/55">{printer ? `Connected: ${printer.name}` : "Not connected"}</span></div>
              {printer ? <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={disconnect}>Disconnect</button> : (
                <div className="flex gap-2">
                  {support.usb && <button type="button" className="btn btn-dark !min-h-9 !px-3 text-sm" onClick={() => connect("usb")}>Connect USB printer</button>}
                  <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={() => setPrinter(connectDemo((n) => setSent(`Sent ${n} bytes to the demo printer. A real printer would now print the slip.`)))}>Use demo printer</button>
                  {support.serial && <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={() => connect("serial")}>Connect Bluetooth</button>}
                </div>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink/60">
              {support.usb || support.serial
                ? "Works with standard ESC/POS thermal slip printers (the common 58 mm USB and Bluetooth ones). The slip is sent straight to the printer, so no printer driver is needed. Use Chrome or Edge on a computer or Android phone."
                : "This browser can't talk to printers directly. Open BU Craves in Chrome or Edge for one-tap printing, or use Print bill below, which uses your computer's own printer driver."}
            </p>
            {sent && <p role="status" className="mt-2 text-xs font-semibold text-leaf">{sent}</p>}
            {pMsg && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{pMsg}</p>}
          </div>

          <div className="card p-4 sm:p-5">
            <div className="flex items-baseline justify-between"><h2 className="font-display text-xl font-bold">Current order</h2><span className="text-sm text-ink/50">{count} item{count === 1 ? "" : "s"}</span></div>
            {lines.length === 0 ? <p className="mt-3 text-sm text-ink/55">Tap a dish to start the bill.</p> : (
              <ul className="mt-3 divide-y divide-line">
                <AnimatePresence initial={false}>
                  {lines.map(({ d, qty }) => (
                    <motion.li key={d.id} layout={!reduce} initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: -16 }} className="flex items-center gap-2 py-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{d.name}</span>
                      <button type="button" className="h-8 w-8 rounded-full border border-line text-lg leading-none" aria-label={`One less ${d.name}`} onClick={() => setQty(d.id, -1)}>−</button>
                      <span className="w-6 text-center font-bold tabular-nums">{qty}</span>
                      <button type="button" className="h-8 w-8 rounded-full border border-line text-lg leading-none" aria-label={`One more ${d.name}`} onClick={() => setQty(d.id, 1)}>+</button>
                      <span className="w-16 text-right text-sm font-bold tabular-nums">{inr(d.price * qty)}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
            <div className="mt-3 flex items-baseline justify-between border-t-2 border-dashed border-ink/20 pt-3"><span className="text-xs font-bold uppercase tracking-wider text-ink/50">Total</span><span className="font-display text-3xl font-bold tabular-nums">{inr(total)}</span></div>
            {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
            <button type="button" className="btn btn-dark mt-3 w-full" disabled={!lines.length || pending} onClick={generate}>{pending ? "Creating bill…" : "Generate bill + QR"}</button>
            <label className="mt-3 flex items-center gap-2 text-xs text-ink/60"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Open the print dialog automatically after each bill</label>
          </div>

          <AnimatePresence mode="wait">
            {slip && (
              <motion.div key={slip.no} className="overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-cream print:hidden" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="mx-auto h-1.5 w-56 rounded-full bg-cream/25" aria-hidden="true" />
                <div className="flex justify-center overflow-hidden pb-1 pt-0" style={{ minHeight: "calc(50mm * 1.5)" }}>
                  <motion.div initial={reduce ? false : { y: "-100%" }} animate={{ y: 0 }} transition={{ duration: 1.1, ease: [0.22, 0.8, 0.3, 1] }} style={{ zoom: 1.5 }} className="slip-shadow">
                    <BillSlip bill={slip} placeName={place.name} qr={qr} host={host} />
                  </motion.div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-primary flex-1" onClick={() => void printBill()}>{printer ? `Print bill on ${printer.name}` : "Print bill (5 × 5 cm)"}</button>
                  <button type="button" className="btn btn-ghost !border-cream/40 !text-cream hover:!bg-cream/10" onClick={() => setBill(null)}>New order</button>
                </div>
                <p className="mt-2 text-xs text-cream/50">{printer ? (printer.kind === "demo" ? "Demo mode: shows the flow without a real printer." : "Sent straight to your slip printer, no dialog.") : "No printer connected: this opens your computer's print dialog. Choose your slip printer, paper 50 × 50 mm, margins none."}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* TODAY'S TALLY */}
      <section className="card p-5" aria-labelledby="tally-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="kicker">Today</p><h2 id="tally-h" className="font-display text-2xl font-bold tracking-[-0.02em]">What was ordered</h2></div>
          <div className="flex gap-6 text-right">
            <div><p className="font-display text-3xl font-bold tabular-nums">{day.bills}</p><p className="text-xs text-ink/50">bills</p></div>
            <div><p className="font-display text-3xl font-bold tabular-nums">{inr(day.revenue)}</p><p className="text-xs text-ink/50">billed</p></div>
          </div>
        </div>
        {day.items.length === 0 ? <p className="mt-4 text-sm text-ink/55">No bills yet today. Counts appear here as you bill.</p> : (
          <ul className="mt-4 space-y-2.5">
            {day.items.slice(0, 15).map((it, i) => (
              <li key={it.name} className="grid grid-cols-[1.5rem_minmax(0,1fr)_8.5rem] items-center gap-3">
                <span className="font-pixel text-xs text-ink/40">{i + 1}</span>
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{it.name}</p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/8"><motion.div className="h-full rounded-full bg-brand" initial={reduce ? false : { width: 0 }} animate={{ width: `${(it.qty / max) * 100}%` }} transition={{ duration: 0.7, delay: i * 0.04 }} /></div></div>
                <span className="whitespace-nowrap text-right font-display text-xl font-bold tabular-nums">{it.qty}<span className="ml-1 text-xs font-medium text-ink/45">in {it.bills} bill{it.bills === 1 ? "" : "s"}</span></span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* print copy: only this is visible when printing */}
      {slip && <div className="slip-print hidden print:block" aria-hidden="true"><BillSlip bill={slip} placeName={place.name} qr={qr} host={host} /></div>}
    </div>
  );
}
